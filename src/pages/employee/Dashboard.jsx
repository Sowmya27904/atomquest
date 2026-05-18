import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { goalService, cycleService, computeScore, QUARTERS } from '../../services/goalService';
import { Target, Plus, CheckCircle, Clock, AlertTriangle, TrendingUp, FileText } from 'lucide-react';

const statusBadge = {
  draft: <span className="badge-draft">Draft</span>,
  submitted: <span className="badge-submitted">Submitted — Pending Approval</span>,
  approved: <span className="badge-approved">Approved</span>,
  rejected: <span className="badge-rejected">Returned for Rework</span>,
};

function ProgressBar({ value, max = 100, color = 'bg-brand-500' }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="w-full bg-slate-100 rounded-full h-2">
      <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: pct + '%' }} />
    </div>
  );
}

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [sheet, setSheet] = useState(null);
  const [cycle, setCycle] = useState({});

  useEffect(() => {
    const sheets = goalService.getByEmployee(user.id);
    const active = sheets.find(s => s.status !== 'rejected') || sheets[0] || null;
    setSheet(active);
    setCycle(cycleService.get());
  }, [user.id]);

  const quarter = cycle.activeQuarter || 'q1';
  const quarterLabel = QUARTERS.find(q => q.id === quarter)?.label || 'Q1';

  // compute weighted overall score
  const overallScore = sheet?.goals?.length
    ? sheet.goals.reduce((acc, g) => {
        const ach = g.achievements?.[quarter] || {};
        const s = computeScore(g, ach);
        return acc + (s !== null ? (s * Number(g.weightage)) / 100 : 0);
      }, 0)
    : null;

  const completedGoals = sheet?.goals?.filter(g => g.achievements?.[quarter]?.status === 'Completed').length || 0;
  const totalGoals = sheet?.goals?.length || 0;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Good morning, {user.name.split(' ')[0]} 👋</h1>
          <p className="text-slate-500 mt-1">{user.department} · {quarterLabel} in progress</p>
        </div>
        {!sheet && (
          <Link to="/employee/goals" className="btn-primary">
            <Plus className="w-4 h-4" />
            Create Goal Sheet
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Goals</span>
            <Target className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-3xl font-bold text-slate-800">{totalGoals}</div>
          <div className="text-sm text-slate-500 mt-1">of max 8</div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Completed</span>
            <CheckCircle className="w-4 h-4 text-green-400" />
          </div>
          <div className="text-3xl font-bold text-slate-800">{completedGoals}</div>
          <div className="text-sm text-slate-500 mt-1">this quarter</div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Overall Score</span>
            <TrendingUp className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-3xl font-bold text-slate-800">
            {overallScore !== null ? Math.round(overallScore) + '%' : '—'}
          </div>
          <div className="text-sm text-slate-500 mt-1">weighted avg</div>
        </div>
      </div>

      {/* Goal Sheet Status */}
      {!sheet ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
            <FileText className="w-8 h-8 text-brand-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-700 mb-2">No goals yet</h3>
          <p className="text-slate-500 text-sm mb-6 max-w-sm">Start by creating your goal sheet for this cycle. You can set up to 8 goals with a combined weightage of 100%.</p>
          <Link to="/employee/goals" className="btn-primary">
            <Plus className="w-4 h-4" />
            Create Goal Sheet
          </Link>
        </div>
      ) : (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-slate-800">Goal Sheet — {cycle.currentYear || new Date().getFullYear()}</h2>
              <div className="mt-1">{statusBadge[sheet.status]}</div>
            </div>
            <Link to={`/employee/goals/${sheet.id}`} className="btn-secondary text-xs">
              {sheet.locked ? 'View Goals' : 'Edit Goals'}
            </Link>
          </div>

          {sheet.status === 'rejected' && sheet.rejectionReason && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg px-4 py-3 mb-5">
              <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium text-red-700">Returned by Manager</div>
                <div className="text-sm text-red-600 mt-0.5">{sheet.rejectionReason}</div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {sheet.goals.map((goal, i) => {
              const ach = goal.achievements?.[quarter] || {};
              const score = computeScore(goal, ach);
              return (
                <div key={goal.id} className="border border-slate-100 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded">{goal.thrustArea}</span>
                        {goal.isShared && <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded">Shared</span>}
                      </div>
                      <div className="font-medium text-slate-800 mt-1.5">{goal.title}</div>
                      {goal.description && <div className="text-sm text-slate-500 mt-0.5 line-clamp-1">{goal.description}</div>}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs text-slate-400">Weight</div>
                      <div className="font-bold text-slate-800">{goal.weightage}%</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-50">
                    <div className="text-xs text-slate-500">
                      Target: <span className="font-medium text-slate-700">
                        {goal.uom === 'timeline' ? goal.targetDate : (goal.targetValue || 'Zero')}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Achievement: <span className="font-medium text-slate-700">
                        {ach.value !== undefined ? ach.value : '—'}
                      </span>
                    </div>
                    {score !== null && (
                      <div className="text-xs font-semibold text-brand-600">Score: {score}%</div>
                    )}
                    {ach.status && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-auto ${
                        ach.status === 'Completed' ? 'bg-green-100 text-green-700'
                        : ach.status === 'On Track' ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                      }`}>{ach.status}</span>
                    )}
                  </div>

                  {score !== null && (
                    <div className="mt-2">
                      <ProgressBar value={score} color={score >= 80 ? 'bg-green-500' : score >= 50 ? 'bg-amber-400' : 'bg-red-400'} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
