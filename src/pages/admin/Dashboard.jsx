import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { goalService, userService, cycleService, computeScore, QUARTERS } from '../../services/goalService';
import {
  Users, Target, CheckCircle, Clock, AlertTriangle,
  BarChart2, FileText, Settings, Share2, ChevronRight,
  Lock, Unlock
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, color = 'text-brand-500', bg = 'bg-brand-50' }) {
  return (
    <div className="card">
      <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-3`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="text-2xl font-bold text-slate-800">{value}</div>
      <div className="text-sm text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [allSheets, setAllSheets] = useState([]);
  const [users, setUsers] = useState([]);
  const [cycle, setCycle] = useState({});
  const [unlockId, setUnlockId] = useState('');
  const [unlockReason, setUnlockReason] = useState('');

  const reload = () => {
    const sheets = goalService.getAll();
    const u = userService.getAll();
    const c = cycleService.get();
    setAllSheets(sheets);
    setUsers(u);
    setCycle(c);
    const employees = u.filter(u => u.role === 'employee');
    const quarter = c.activeQuarter || 'q1';
    setStats({
      totalEmployees: employees.length,
      submitted: sheets.filter(s => s.status === 'submitted').length,
      approved: sheets.filter(s => s.status === 'approved').length,
      pending: sheets.filter(s => s.status === 'submitted').length,
      noGoals: employees.filter(e => !sheets.find(s => s.employeeId === e.id && s.status !== 'rejected')).length,
      checkinsDone: sheets.filter(s => s.status === 'approved' && s.checkinComments?.[quarter]).length,
      locked: sheets.filter(s => s.locked).length,
    });
  };

  useEffect(reload, []);

  const quarter = cycle.activeQuarter || 'q1';
  const quarterLabel = QUARTERS.find(q => q.id === quarter)?.label;

  const handleUnlock = (sheetId) => {
    if (!unlockReason.trim()) return;
    goalService.unlock(sheetId, 'admin1', unlockReason);
    setUnlockId('');
    setUnlockReason('');
    reload();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Admin Overview</h1>
        <p className="text-slate-500 mt-1">Org-wide goal tracking · {cycle.currentYear} · {quarterLabel}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users} label="Total Employees" value={stats.totalEmployees || 0} />
        <StatCard icon={Clock} label="Pending Approval" value={stats.submitted || 0} color="text-amber-500" bg="bg-amber-50" />
        <StatCard icon={CheckCircle} label="Goals Approved" value={stats.approved || 0} color="text-green-500" bg="bg-green-50" />
        <StatCard icon={AlertTriangle} label="No Goals Yet" value={stats.noGoals || 0} color="text-red-500" bg="bg-red-50" />
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { to: '/admin/cycle', icon: Settings, label: 'Cycle Config', desc: 'Manage quarters & windows', color: 'text-brand-600' },
          { to: '/admin/shared-goals', icon: Share2, label: 'Push Shared Goals', desc: 'Deploy KPIs to teams', color: 'text-purple-600' },
          { to: '/admin/reports', icon: BarChart2, label: 'Reports & Export', desc: 'CSV / Excel download', color: 'text-teal-600' },
          { to: '/admin/audit', icon: FileText, label: 'Audit Log', desc: 'Track all changes', color: 'text-orange-600' },
        ].map(item => (
          <Link key={item.to} to={item.to} className="card hover:shadow-md transition-shadow flex items-start gap-3 group">
            <item.icon className={`w-5 h-5 ${item.color} mt-0.5 shrink-0`} />
            <div>
              <div className="font-semibold text-slate-800 group-hover:text-brand-700 transition-colors">{item.label}</div>
              <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 ml-auto group-hover:text-brand-400 transition-colors mt-0.5" />
          </Link>
        ))}
      </div>

      {/* All Goal Sheets */}
      <div className="card">
        <h2 className="font-semibold text-slate-800 mb-5">All Goal Sheets</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                {['Employee', 'Department', 'Goals', 'Status', 'Score', 'Check-in', 'Locked', 'Action'].map(h => (
                  <th key={h} className="pb-3 px-2 text-xs font-semibold text-slate-400 uppercase text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {allSheets.map(sheet => {
                const emp = users.find(u => u.id === sheet.employeeId);
                const mgr = users.find(u => u.id === emp?.managerId);
                const checkinDone = !!sheet.checkinComments?.[quarter];
                const overallScore = sheet.goals.reduce((acc, g) => {
                  const ach = g.achievements?.[quarter] || {};
                  const s = computeScore(g, ach);
                  return acc + (s !== null ? (s * Number(g.weightage)) / 100 : 0);
                }, 0);

                return (
                  <tr key={sheet.id} className="hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <div className="font-medium text-slate-800">{emp?.name || '—'}</div>
                      <div className="text-xs text-slate-400">{mgr?.name ? `Manager: ${mgr.name}` : ''}</div>
                    </td>
                    <td className="py-3 px-2 text-slate-500">{emp?.department}</td>
                    <td className="py-3 px-2 font-medium text-slate-700">{sheet.goals.length}</td>
                    <td className="py-3 px-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        sheet.status === 'approved' ? 'bg-green-100 text-green-700'
                        : sheet.status === 'submitted' ? 'bg-amber-100 text-amber-700'
                        : sheet.status === 'rejected' ? 'bg-red-100 text-red-700'
                        : 'bg-slate-100 text-slate-600'
                      }`}>{sheet.status}</span>
                    </td>
                    <td className="py-3 px-2">
                      <span className={`font-semibold ${overallScore >= 80 ? 'text-green-600' : overallScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                        {overallScore > 0 ? Math.round(overallScore) + '%' : '—'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      {checkinDone ? <CheckCircle className="w-4 h-4 text-green-500 mx-auto" /> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="py-3 px-2 text-center">
                      {sheet.locked
                        ? <Lock className="w-4 h-4 text-slate-400 mx-auto" />
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="py-3 px-2">
                      {sheet.locked && (
                        unlockId === sheet.id ? (
                          <div className="flex gap-1">
                            <input className="input text-xs py-1 w-32" placeholder="Reason…" value={unlockReason} onChange={e => setUnlockReason(e.target.value)} />
                            <button onClick={() => handleUnlock(sheet.id)} className="btn-danger text-xs py-1 px-2">Unlock</button>
                            <button onClick={() => setUnlockId('')} className="btn-secondary text-xs py-1 px-2">Cancel</button>
                          </div>
                        ) : (
                          <button onClick={() => { setUnlockId(sheet.id); setUnlockReason(''); }} className="text-xs text-brand-600 hover:text-brand-800 font-medium flex items-center gap-1">
                            <Unlock className="w-3 h-3" /> Unlock
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
              {allSheets.length === 0 && (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400">No goal sheets yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
