import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  goalService, validateGoals, THRUST_AREAS, UOM_TYPES, GOAL_STATUSES,
  computeScore, cycleService, QUARTERS
} from '../../services/goalService';
import {
  Plus, Trash2, Save, Send, Lock, AlertCircle, CheckCircle,
  ChevronDown, ChevronUp, Info, Target, Edit3
} from 'lucide-react';

const emptyGoal = () => ({
  id: null,
  thrustArea: '',
  title: '',
  description: '',
  uom: '',
  targetValue: '',
  targetDate: '',
  weightage: '',
  achievements: {},
});

function GoalRow({ goal, index, onChange, onDelete, locked, isShared, activeQuarter, sheetId, onSaveAchievement, userId }) {
  const [expanded, setExpanded] = useState(true);
  const [saving, setSaving] = useState(false);
  const [achData, setAchData] = useState(goal.achievements?.[activeQuarter] || {});

  const uomInfo = UOM_TYPES.find(u => u.value === goal.uom);
  const score = computeScore(goal, achData);

  const handleSaveAch = () => {
    setSaving(true);
    goalService.saveAchievement(sheetId, goal.id, activeQuarter, achData, userId);
    setTimeout(() => setSaving(false), 600);
  };

  return (
    <div className={`border rounded-xl overflow-hidden transition-all ${locked ? 'border-slate-100' : 'border-slate-200'}`}>
      {/* Goal header */}
      <div
        className={`flex items-center gap-3 px-4 py-3 cursor-pointer ${locked ? 'bg-slate-50' : 'bg-white hover:bg-slate-50'}`}
        onClick={() => setExpanded(e => !e)}
      >
        <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-slate-800 truncate">{goal.title || <span className="text-slate-400 italic">Untitled goal</span>}</div>
          <div className="flex items-center gap-2 mt-0.5">
            {goal.thrustArea && <span className="text-xs text-brand-600">{goal.thrustArea}</span>}
            {goal.weightage && <span className="text-xs text-slate-400">{goal.weightage}% weight</span>}
            {isShared && <span className="text-xs bg-purple-100 text-purple-600 px-1.5 rounded">Shared</span>}
            {locked && <Lock className="w-3 h-3 text-slate-400" />}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!locked && !isShared && (
            <button
              onClick={e => { e.stopPropagation(); onDelete(index); }}
              className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {expanded && (
        <div className="p-4 border-t border-slate-100 space-y-4">
          {/* Goal definition fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Thrust Area *</label>
              <select className="select" value={goal.thrustArea} onChange={e => onChange(index, 'thrustArea', e.target.value)} disabled={locked || isShared}>
                <option value="">Select area…</option>
                {THRUST_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Unit of Measurement *</label>
              <select className="select" value={goal.uom} onChange={e => onChange(index, 'uom', e.target.value)} disabled={locked || isShared}>
                <option value="">Select UoM…</option>
                {UOM_TYPES.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Goal Title *</label>
            <input className="input" value={goal.title} onChange={e => onChange(index, 'title', e.target.value)} placeholder="e.g. Increase quarterly sales revenue" disabled={locked || isShared} />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={2} value={goal.description} onChange={e => onChange(index, 'description', e.target.value)} placeholder="Optional context…" disabled={locked || isShared} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">
                {goal.uom === 'timeline' ? 'Target Date *' : goal.uom === 'zero' ? 'Target' : 'Target Value *'}
              </label>
              {goal.uom === 'timeline' ? (
                <input type="date" className="input" value={goal.targetDate} onChange={e => onChange(index, 'targetDate', e.target.value)} disabled={locked || isShared} />
              ) : goal.uom === 'zero' ? (
                <input className="input bg-slate-50" value="0 (Zero-based)" disabled />
              ) : (
                <input type="number" className="input" value={goal.targetValue} onChange={e => onChange(index, 'targetValue', e.target.value)} placeholder={goal.uom?.includes('percent') ? 'e.g. 85 (%)' : 'e.g. 50,00,000'} disabled={locked || isShared} />
              )}
            </div>
            <div>
              <label className="label">Weightage (%) * — min 10%</label>
              <input
                type="number" min="10" max="100" className="input"
                value={goal.weightage}
                onChange={e => onChange(index, 'weightage', e.target.value)}
                placeholder="e.g. 30"
                disabled={locked && !isShared}
              />
              {isShared && !locked && (
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><Info className="w-3 h-3" /> Only weightage can be changed for shared goals</p>
              )}
            </div>
          </div>

          {/* Achievement section — only if locked/approved */}
          {locked && sheetId && (
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-brand-500" />
                  {QUARTERS.find(q => q.id === activeQuarter)?.label} — Achievement Update
                </h4>
                {score !== null && (
                  <span className={`text-sm font-bold ${score >= 80 ? 'text-green-600' : score >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                    Score: {score}%
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Actual Achievement</label>
                  {goal.uom === 'timeline' ? (
                    <input type="date" className="input" value={achData.completionDate || ''} onChange={e => setAchData(d => ({ ...d, completionDate: e.target.value }))} />
                  ) : (
                    <input type="number" className="input" value={achData.value ?? ''} onChange={e => setAchData(d => ({ ...d, value: e.target.value === '' ? undefined : Number(e.target.value) }))} placeholder="Enter actual" />
                  )}
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="select" value={achData.status || ''} onChange={e => setAchData(d => ({ ...d, status: e.target.value }))}>
                    <option value="">Select…</option>
                    {GOAL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <button onClick={handleSaveAch} disabled={saving} className="btn-primary w-full justify-center">
                    {saving ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {saving ? 'Saved!' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function GoalSheet() {
  const { user } = useAuth();
  const { sheetId } = useParams();
  const navigate = useNavigate();
  const [goals, setGoals] = useState([emptyGoal()]);
  const [sheet, setSheet] = useState(null);
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const cycle = cycleService.get();
  const activeQuarter = cycle.activeQuarter || 'q1';

  useEffect(() => {
    if (sheetId) {
      const s = goalService.getById(sheetId);
      if (s) {
        setSheet(s);
        setGoals(s.goals.map(g => ({ ...g })));
      }
    } else {
      const sheets = goalService.getByEmployee(user.id);
      const existing = sheets.find(s => s.status !== 'rejected');
      if (existing) {
        setSheet(existing);
        setGoals(existing.goals.map(g => ({ ...g })));
      }
    }
  }, [sheetId, user.id]);

  const locked = sheet?.locked || false;
  const totalWeight = goals.reduce((s, g) => s + Number(g.weightage || 0), 0);

  const handleChange = (i, field, val) => {
    setGoals(gs => gs.map((g, idx) => idx === i ? { ...g, [field]: val } : g));
    setErrors([]);
  };

  const addGoal = () => {
    if (goals.length >= 8) return;
    setGoals(gs => [...gs, emptyGoal()]);
  };

  const deleteGoal = (i) => setGoals(gs => gs.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    setSaving(true);
    setErrors([]);
    let result;
    if (sheet) {
      result = goalService.update(sheet.id, goals, user.id);
    } else {
      result = goalService.create(user.id, goals);
      if (result.ok) setSheet(result.sheet);
    }
    if (!result.ok) setErrors(result.errors);
    else setSuccess('Goal sheet saved successfully!');
    setSaving(false);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrors([]);
    // Save first if not yet saved
    let currentSheet = sheet;
    if (!currentSheet) {
      const r = goalService.create(user.id, goals);
      if (!r.ok) { setErrors(r.errors); setSubmitting(false); return; }
      currentSheet = r.sheet;
      setSheet(r.sheet);
    } else {
      const r = goalService.update(currentSheet.id, goals, user.id);
      if (!r.ok) { setErrors(r.errors); setSubmitting(false); return; }
    }
    const r2 = goalService.submit(currentSheet.id, user.id);
    if (!r2.ok) setErrors(r2.errors);
    else {
      setSuccess('Goal sheet submitted for manager approval!');
      const updated = goalService.getById(currentSheet.id);
      setSheet(updated);
    }
    setSubmitting(false);
  };

  const weightOk = Math.abs(totalWeight - 100) < 0.01;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Target className="w-6 h-6 text-brand-500" />
            Goal Sheet — {cycle.currentYear || new Date().getFullYear()}
          </h1>
          <p className="text-slate-500 mt-1">
            {locked
              ? 'Goal sheet is locked. Update quarterly achievements below.'
              : 'Define your goals, set targets, and assign weightages.'}
          </p>
        </div>
        {sheet && (
          <div className="text-right">
            <div className="text-xs text-slate-400 mb-1">Status</div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
              sheet.status === 'approved' ? 'bg-green-100 text-green-700'
              : sheet.status === 'submitted' ? 'bg-amber-100 text-amber-700'
              : sheet.status === 'rejected' ? 'bg-red-100 text-red-700'
              : 'bg-slate-100 text-slate-600'
            }`}>{sheet.status}</span>
          </div>
        )}
      </div>

      {/* Weightage Bar */}
      <div className={`card mb-6 ${weightOk ? 'border-green-200' : 'border-amber-200'}`}>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-700">Total Weightage</span>
          <span className={`text-lg font-bold ${weightOk ? 'text-green-600' : totalWeight > 100 ? 'text-red-600' : 'text-amber-600'}`}>
            {totalWeight}% / 100%
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5">
          <div
            className={`h-2.5 rounded-full transition-all ${weightOk ? 'bg-green-500' : totalWeight > 100 ? 'bg-red-500' : 'bg-amber-400'}`}
            style={{ width: Math.min(100, totalWeight) + '%' }}
          />
        </div>
        <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
          <span>{goals.length} / 8 goals</span>
          <span>·</span>
          <span>Each goal: min 10% weight</span>
          {!weightOk && <span className="text-amber-600 font-medium">· Must total exactly 100%</span>}
        </div>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 text-red-700 font-semibold mb-2">
            <AlertCircle className="w-4 h-4" />
            Please fix the following errors:
          </div>
          <ul className="space-y-1">
            {errors.map((e, i) => <li key={i} className="text-sm text-red-600">• {e}</li>)}
          </ul>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-100 rounded-xl p-4 mb-6 flex items-center gap-2 text-green-700">
          <CheckCircle className="w-4 h-4" />
          {success}
        </div>
      )}

      {/* Rejection reason */}
      {sheet?.status === 'rejected' && sheet.rejectionReason && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-6">
          <div className="text-sm font-semibold text-red-700 mb-1">Returned by Manager</div>
          <div className="text-sm text-red-600">{sheet.rejectionReason}</div>
        </div>
      )}

      {/* Goals */}
      <div className="space-y-4 mb-6">
        {goals.map((goal, i) => (
          <GoalRow
            key={goal.id || i}
            goal={goal}
            index={i}
            onChange={handleChange}
            onDelete={deleteGoal}
            locked={locked}
            isShared={goal.isShared}
            activeQuarter={activeQuarter}
            sheetId={sheet?.id}
            onSaveAchievement={(goalId, data) => {
              goalService.saveAchievement(sheet.id, goalId, activeQuarter, data, user.id);
            }}
            userId={user.id}
          />
        ))}
      </div>

      {/* Add Goal */}
      {!locked && goals.length < 8 && (
        <button onClick={addGoal} className="btn-secondary w-full justify-center py-3 border-dashed mb-6">
          <Plus className="w-4 h-4" />
          Add Goal ({goals.length}/8)
        </button>
      )}

      {/* Actions */}
      {!locked && (
        <div className="flex items-center gap-3 justify-end">
          <button onClick={handleSave} disabled={saving} className="btn-secondary">
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          {sheet?.status !== 'submitted' && sheet?.status !== 'approved' && (
            <button onClick={handleSubmit} disabled={submitting || !weightOk} className="btn-primary">
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting…' : 'Submit for Approval'}
            </button>
          )}
        </div>
      )}

      {locked && sheet?.status === 'submitted' && (
        <div className="text-center py-4 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Lock className="w-4 h-4" />
          Submitted — awaiting manager approval
        </div>
      )}
    </div>
  );
}
