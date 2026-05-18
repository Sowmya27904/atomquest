import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { goalService, userService, computeScore, cycleService, UOM_TYPES, QUARTERS } from '../../services/goalService';
import { ArrowLeft, MessageSquare, TrendingUp, CheckCircle, Save } from 'lucide-react';

export default function CheckinView() {
  const { sheetId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [comment, setComment] = useState('');
  const [saved, setSaved] = useState(false);
  const cycle = cycleService.get();
  const quarter = cycle.activeQuarter || 'q1';
  const quarterLabel = QUARTERS.find(q => q.id === quarter)?.label;

  useEffect(() => {
    const s = goalService.getById(sheetId);
    if (s) {
      setSheet(s);
      setEmployee(userService.getById(s.employeeId));
      setComment(s.checkinComments?.[quarter]?.comment || '');
    }
  }, [sheetId, quarter]);

  if (!sheet) return <div className="p-8">Loading…</div>;

  const overallScore = sheet.goals.reduce((acc, g) => {
    const ach = g.achievements?.[quarter] || {};
    const s = computeScore(g, ach);
    return acc + (s !== null ? (s * Number(g.weightage)) / 100 : 0);
  }, 0);

  const handleSave = () => {
    goalService.addCheckinComment(sheetId, quarter, comment, user.id);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    const updated = goalService.getById(sheetId);
    setSheet(updated);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate('/manager')} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-brand-500" />
            {quarterLabel} — Check-in
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-slate-600 font-medium">{employee?.name}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 text-sm">{employee?.department}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Overall Score</div>
          <div className={`text-3xl font-bold ${overallScore >= 80 ? 'text-green-600' : overallScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
            {Math.round(overallScore)}%
          </div>
        </div>
      </div>

      {/* Goals Table */}
      <div className="card mb-6 overflow-x-auto">
        <h2 className="font-semibold text-slate-800 mb-4">Goal-wise Progress</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left">
              <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase">Goal</th>
              <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase">UoM</th>
              <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase text-right">Target</th>
              <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase text-right">Actual</th>
              <th className="pb-3 pr-4 text-xs font-semibold text-slate-400 uppercase text-center">Score</th>
              <th className="pb-3 text-xs font-semibold text-slate-400 uppercase text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sheet.goals.map(goal => {
              const ach = goal.achievements?.[quarter] || {};
              const score = computeScore(goal, ach);
              const uomLabel = UOM_TYPES.find(u => u.value === goal.uom)?.label?.split(' —')[0] || goal.uom;

              return (
                <tr key={goal.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-slate-800">{goal.title}</div>
                    <div className="text-xs text-slate-400">{goal.thrustArea} · {goal.weightage}%</div>
                  </td>
                  <td className="py-3 pr-4 text-slate-500 text-xs">{uomLabel}</td>
                  <td className="py-3 pr-4 text-right font-medium text-slate-700">
                    {goal.uom === 'timeline' ? goal.targetDate : (goal.uom === 'zero' ? '0' : goal.targetValue)}
                  </td>
                  <td className="py-3 pr-4 text-right font-medium text-slate-700">
                    {goal.uom === 'timeline' ? (ach.completionDate || '—') : (ach.value !== undefined ? ach.value : '—')}
                  </td>
                  <td className="py-3 pr-4 text-center">
                    {score !== null ? (
                      <span className={`font-bold text-sm ${score >= 80 ? 'text-green-600' : score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                        {score}%
                      </span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      ach.status === 'Completed' ? 'bg-green-100 text-green-700'
                      : ach.status === 'On Track' ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                    }`}>{ach.status || 'Not Started'}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Check-in Comment */}
      <div className="card">
        <h2 className="font-semibold text-slate-800 mb-1 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-brand-500" />
          Manager Check-in Comment
        </h2>
        <p className="text-sm text-slate-500 mb-4">Document your discussion and feedback for this quarter's check-in.</p>
        <textarea
          className="input resize-none"
          rows={4}
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder="e.g. Good progress on revenue targets. Discussed challenges with TAT improvement. Action: review process flow with ops team by end of Q2…"
        />
        {sheet.checkinComments?.[quarter] && (
          <div className="text-xs text-slate-400 mt-2">
            Last updated: {new Date(sheet.checkinComments[quarter].ts).toLocaleString('en-IN')}
          </div>
        )}
        <div className="flex justify-end mt-4">
          <button onClick={handleSave} className="btn-primary">
            {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save Check-in'}
          </button>
        </div>
      </div>
    </div>
  );
}
