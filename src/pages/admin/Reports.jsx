import { useState } from 'react';
import { goalService, userService, computeScore, exportToCSV, QUARTERS, UOM_TYPES } from '../../services/goalService';
import { Download, BarChart2, Filter } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Reports() {
  const [quarter, setQuarter] = useState('q1');
  const sheets = goalService.getAll();
  const users = userService.getAll();

  const filtered = sheets.filter(s => s.status === 'approved');

  const handleExportCSV = () => {
    const rows = exportToCSV(quarter);
    const csv = rows.map(r => r.map(c => `"${(c ?? '').toString().replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `achievement_report_${quarter}.csv`; a.click();
  };

  const handleExportExcel = () => {
    const rows = exportToCSV(quarter);
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Achievement Report');
    XLSX.writeFile(wb, `achievement_report_${quarter}.xlsx`);
  };

  // Summary stats per department
  const deptMap = {};
  filtered.forEach(sheet => {
    const emp = users.find(u => u.id === sheet.employeeId);
    const dept = emp?.department || 'Unknown';
    if (!deptMap[dept]) deptMap[dept] = { total: 0, scoreSum: 0, count: 0 };
    deptMap[dept].total++;
    sheet.goals.forEach(g => {
      const ach = g.achievements?.[quarter] || {};
      const s = computeScore(g, ach);
      if (s !== null) {
        deptMap[dept].scoreSum += (s * Number(g.weightage)) / 100;
        deptMap[dept].count++;
      }
    });
  });

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-brand-500" />
            Reports & Export
          </h1>
          <p className="text-slate-500 mt-1">Achievement data for approved goal sheets</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="select w-40" value={quarter} onChange={e => setQuarter(e.target.value)}>
            {QUARTERS.map(q => <option key={q.id} value={q.id}>{q.label}</option>)}
          </select>
          <button onClick={handleExportCSV} className="btn-secondary">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button onClick={handleExportExcel} className="btn-primary">
            <Download className="w-4 h-4" />
            Export Excel
          </button>
        </div>
      </div>

      {/* Dept summary */}
      {Object.keys(deptMap).length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {Object.entries(deptMap).map(([dept, d]) => (
            <div key={dept} className="card">
              <div className="font-semibold text-slate-800 mb-1">{dept}</div>
              <div className="text-2xl font-bold text-brand-600">
                {d.count ? Math.round(d.scoreSum / d.total) + '%' : '—'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{d.total} employees · avg weighted score</div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed table */}
      <div className="card overflow-x-auto">
        <h2 className="font-semibold text-slate-800 mb-4">
          Planned vs Actual — {QUARTERS.find(q => q.id === quarter)?.label}
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              {['Employee', 'Goal Title', 'Thrust Area', 'UoM', 'Target', 'Actual', 'Score', 'Status'].map(h => (
                <th key={h} className="pb-3 px-2 text-xs font-semibold text-slate-400 uppercase text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="py-8 text-center text-slate-400">No approved goal sheets yet</td></tr>
            )}
            {filtered.flatMap(sheet => {
              const emp = users.find(u => u.id === sheet.employeeId);
              return sheet.goals.map(goal => {
                const ach = goal.achievements?.[quarter] || {};
                const score = computeScore(goal, ach);
                return (
                  <tr key={`${sheet.id}-${goal.id}`} className="hover:bg-slate-50">
                    <td className="py-3 px-2 font-medium text-slate-800">{emp?.name}</td>
                    <td className="py-3 px-2 text-slate-700 max-w-48">
                      <div className="truncate">{goal.title}</div>
                      <div className="text-xs text-slate-400">{goal.weightage}% weight</div>
                    </td>
                    <td className="py-3 px-2 text-slate-500 text-xs">{goal.thrustArea}</td>
                    <td className="py-3 px-2 text-xs text-slate-500">{UOM_TYPES.find(u => u.value === goal.uom)?.label?.split(' —')[0]}</td>
                    <td className="py-3 px-2 font-medium text-slate-700">
                      {goal.uom === 'timeline' ? goal.targetDate : (goal.uom === 'zero' ? '0' : goal.targetValue)}
                    </td>
                    <td className="py-3 px-2 font-medium text-slate-700">
                      {goal.uom === 'timeline' ? (ach.completionDate || '—') : (ach.value !== undefined ? ach.value : '—')}
                    </td>
                    <td className="py-3 px-2">
                      {score !== null ? (
                        <span className={`font-bold ${score >= 80 ? 'text-green-600' : score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                          {score}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3 px-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        ach.status === 'Completed' ? 'bg-green-100 text-green-700'
                        : ach.status === 'On Track' ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                      }`}>{ach.status || 'Not Started'}</span>
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
