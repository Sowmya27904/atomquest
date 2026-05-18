import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { cycleService, QUARTERS } from '../../services/goalService';
import { Settings, Save, CheckCircle, Calendar } from 'lucide-react';

export default function CycleConfig() {
  const { user } = useAuth();
  const [config, setConfig] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setConfig(cycleService.get());
  }, []);

  const handleSave = () => {
    cycleService.update(config, user.id);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Settings className="w-6 h-6 text-brand-500" />
          Cycle Configuration
        </h1>
        <p className="text-slate-500 mt-1">Manage the goal-setting cycle and active quarter windows.</p>
      </div>

      <div className="card mb-6">
        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brand-400" />
          Cycle Settings
        </h2>
        <div className="space-y-4">
          <div>
            <label className="label">Performance Year</label>
            <input
              type="number"
              className="input"
              value={config.currentYear || new Date().getFullYear()}
              onChange={e => setConfig(c => ({ ...c, currentYear: Number(e.target.value) }))}
            />
          </div>

          <div>
            <label className="label">Active Quarter (for check-ins)</label>
            <select
              className="select"
              value={config.activeQuarter || 'q1'}
              onChange={e => setConfig(c => ({ ...c, activeQuarter: e.target.value }))}
            >
              {QUARTERS.map(q => (
                <option key={q.id} value={q.id}>{q.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <input
              type="checkbox"
              id="goalOpen"
              checked={config.goalSettingOpen || false}
              onChange={e => setConfig(c => ({ ...c, goalSettingOpen: e.target.checked }))}
              className="w-4 h-4 accent-brand-600"
            />
            <label htmlFor="goalOpen" className="cursor-pointer">
              <div className="font-medium text-slate-800 text-sm">Goal Setting Window Open</div>
              <div className="text-xs text-slate-500 mt-0.5">When enabled, employees can create and submit new goal sheets</div>
            </label>
          </div>
        </div>
      </div>

      {/* Quarter schedule reference */}
      <div className="card mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Check-in Schedule</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="pb-3 text-left text-xs font-semibold text-slate-400 uppercase">Period</th>
                <th className="pb-3 text-left text-xs font-semibold text-slate-400 uppercase">Window Opens</th>
                <th className="pb-3 text-left text-xs font-semibold text-slate-400 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {[
                { period: 'Goal Setting (Phase 1)', opens: '1st May', action: 'Goal Creation, Submission & Approval' },
                { period: 'Q1 Check-in', opens: 'July', action: 'Progress Update — Planned vs Actual' },
                { period: 'Q2 Check-in', opens: 'October', action: 'Progress Update — Planned vs Actual' },
                { period: 'Q3 Check-in', opens: 'January', action: 'Progress Update — Planned vs Actual' },
                { period: 'Q4 / Annual', opens: 'March / April', action: 'Final Achievement Capture' },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="py-3 font-medium text-slate-800">{row.period}</td>
                  <td className="py-3 text-slate-500">{row.opens}</td>
                  <td className="py-3 text-slate-500">{row.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} className="btn-primary">
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? 'Saved!' : 'Save Configuration'}
        </button>
      </div>
    </div>
  );
}
