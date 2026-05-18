import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { goalService, userService, validateGoals, THRUST_AREAS, UOM_TYPES } from '../../services/goalService';
import { CheckCircle, XCircle, Edit3, AlertCircle, ArrowLeft, Lock } from 'lucide-react';

export default function ApprovalDetail() {
  const { sheetId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [editedGoals, setEditedGoals] = useState([]);
  const [inlineEdit, setInlineEdit] = useState(false);
  const [errors, setErrors] = useState([]);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const s = goalService.getById(sheetId);
    if (s) {
      setSheet(s);
      setEditedGoals(s.goals.map(g => ({ ...g })));
      setEmployee(userService.getById(s.employeeId));
    }
  }, [sheetId]);

  if (!sheet) return <div className="p-8 text-slate-400">Loading…</div>;

  const handleGoalChange = (i, field, val) => {
    setEditedGoals(gs => gs.map((g, idx) => idx === i ? { ...g, [field]: val } : g));
    setErrors([]);
  };

  const handleApprove = () => {
    setLoading(true);
    setErrors([]);
    const goalsToUse = inlineEdit ? editedGoals : null;
    if (goalsToUse) {
      const errs = validateGoals(goalsToUse);
      if (errs.length) { setErrors(errs); setLoading(false); return; }
    }
    const ok = goalService.approve(sheetId, user.id, goalsToUse);
    if (ok.ok) navigate('/manager');
    else setErrors(ok.errors || ['Approval failed.']);
    setLoading(false);
  };

  const handleReject = () => {
    if (!rejectReason.trim()) { setErrors(['Please provide a reason for returning the goals.']); return; }
    goalService.reject(sheetId, user.id, rejectReason);
    navigate('/manager');
  };

  const totalWeight = editedGoals.reduce((s, g) => s + Number(g.weightage || 0), 0);
  const weightOk = Math.abs(totalWeight - 100) < 0.01;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => navigate('/manager')} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Review Goal Sheet</h1>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-sm font-bold flex items-center justify-center">{employee?.name?.[0]}</div>
            <span className="text-slate-600 font-medium">{employee?.name}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 text-sm">{employee?.department}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setInlineEdit(e => !e)}
            className={`btn-secondary text-xs ${inlineEdit ? 'ring-2 ring-brand-300' : ''}`}
          >
            <Edit3 className="w-3 h-3" />
            {inlineEdit ? 'Editing inline' : 'Edit Inline'}
          </button>
        </div>
      </div>

      {inlineEdit && (
        <div className="bg-brand-50 border border-brand-100 rounded-xl px-4 py-3 mb-5 text-sm text-brand-700 flex items-center gap-2">
          <Edit3 className="w-4 h-4 shrink-0" />
          Inline edit mode: you can adjust targets and weightages. The employee will see your changes upon approval.
        </div>
      )}

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
          <div className="flex items-center gap-2 text-red-700 font-semibold mb-2"><AlertCircle className="w-4 h-4" />Errors</div>
          {errors.map((e, i) => <div key={i} className="text-sm text-red-600">• {e}</div>)}
        </div>
      )}

      {/* Weightage indicator if editing */}
      {inlineEdit && (
        <div className={`card mb-4 py-3 ${weightOk ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Total Weightage</span>
            <span className={`font-bold ${weightOk ? 'text-green-700' : 'text-amber-700'}`}>{totalWeight}% / 100%</span>
          </div>
        </div>
      )}

      {/* Goals list */}
      <div className="space-y-4 mb-6">
        {editedGoals.map((goal, i) => (
          <div key={goal.id} className="card border-slate-100">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2 py-0.5 rounded">{goal.thrustArea}</span>
                  {goal.isShared && <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded">Shared Goal</span>}
                </div>
                {inlineEdit ? (
                  <input
                    className="input mt-2 font-medium"
                    value={goal.title}
                    onChange={e => handleGoalChange(i, 'title', e.target.value)}
                    disabled={goal.isShared}
                  />
                ) : (
                  <div className="font-semibold text-slate-800 mt-1">{goal.title}</div>
                )}
                {goal.description && !inlineEdit && (
                  <div className="text-sm text-slate-500 mt-0.5">{goal.description}</div>
                )}
              </div>
              <div className="shrink-0 text-right">
                {inlineEdit ? (
                  <div>
                    <label className="label">Weight %</label>
                    <input
                      type="number" min="10" max="100" className="input w-24 text-right"
                      value={goal.weightage}
                      onChange={e => handleGoalChange(i, 'weightage', e.target.value)}
                    />
                  </div>
                ) : (
                  <div>
                    <div className="text-xs text-slate-400">Weight</div>
                    <div className="text-xl font-bold text-slate-800">{goal.weightage}%</div>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-sm pt-3 border-t border-slate-50">
              <div>
                <div className="text-xs text-slate-400 mb-1">UoM</div>
                {inlineEdit && !goal.isShared ? (
                  <select className="select text-xs" value={goal.uom} onChange={e => handleGoalChange(i, 'uom', e.target.value)}>
                    {UOM_TYPES.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                ) : (
                  <div className="font-medium text-slate-700">{UOM_TYPES.find(u => u.value === goal.uom)?.label || goal.uom}</div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-400 mb-1">Target</div>
                {inlineEdit && !goal.isShared ? (
                  goal.uom === 'timeline' ? (
                    <input type="date" className="input text-xs" value={goal.targetDate} onChange={e => handleGoalChange(i, 'targetDate', e.target.value)} />
                  ) : (
                    <input type="number" className="input text-xs" value={goal.targetValue} onChange={e => handleGoalChange(i, 'targetValue', e.target.value)} />
                  )
                ) : (
                  <div className="font-medium text-slate-700">
                    {goal.uom === 'timeline' ? goal.targetDate : (goal.uom === 'zero' ? 'Zero' : goal.targetValue)}
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-400 mb-1">Thrust Area</div>
                {inlineEdit && !goal.isShared ? (
                  <select className="select text-xs" value={goal.thrustArea} onChange={e => handleGoalChange(i, 'thrustArea', e.target.value)}>
                    {THRUST_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                ) : (
                  <div className="font-medium text-slate-700">{goal.thrustArea}</div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Reject reason */}
      {showReject && (
        <div className="card border-red-100 bg-red-50 mb-6">
          <label className="label text-red-700">Reason for returning goals *</label>
          <textarea
            className="input"
            rows={3}
            value={rejectReason}
            onChange={e => { setRejectReason(e.target.value); setErrors([]); }}
            placeholder="Explain to the employee what needs to change…"
          />
        </div>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-3 justify-end">
        {showReject ? (
          <>
            <button onClick={() => setShowReject(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleReject} className="btn-danger">
              <XCircle className="w-4 h-4" />
              Return to Employee
            </button>
          </>
        ) : (
          <>
            <button onClick={() => setShowReject(true)} className="btn-danger">
              <XCircle className="w-4 h-4" />
              Return for Rework
            </button>
            <button onClick={handleApprove} disabled={loading || (inlineEdit && !weightOk)} className="btn-success">
              <CheckCircle className="w-4 h-4" />
              {loading ? 'Approving…' : 'Approve & Lock'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
