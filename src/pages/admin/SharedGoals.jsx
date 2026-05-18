import { useState } from 'react';
import { goalService, userService, THRUST_AREAS, UOM_TYPES } from '../../services/goalService';
import { Share2, CheckCircle, AlertCircle, Plus } from 'lucide-react';

export default function SharedGoals() {
  const [form, setForm] = useState({
    thrustArea: '', title: '', description: '', uom: '', targetValue: '', targetDate: '', weightage: '10',
  });
  const [selectedEmps, setSelectedEmps] = useState([]);
  const [errors, setErrors] = useState([]);
  const [success, setSuccess] = useState('');

  const employees = userService.getAll().filter(u => u.role === 'employee');

  const toggleEmp = (id) => setSelectedEmps(s => s.includes(id) ? s.filter(e => e !== id) : [...s, id]);

  const handlePush = () => {
    setErrors([]); setSuccess('');
    const errs = [];
    if (!form.thrustArea) errs.push('Thrust area required.');
    if (!form.title.trim()) errs.push('Goal title required.');
    if (!form.uom) errs.push('UoM required.');
    if (selectedEmps.length === 0) errs.push('Select at least one employee.');
    if (Number(form.weightage) < 10) errs.push('Minimum weightage is 10%.');
    if (errs.length) { setErrors(errs); return; }

    goalService.pushSharedGoal('admin1', form, selectedEmps);
    setSuccess(`Shared goal pushed to ${selectedEmps.length} employee(s). They can adjust weightage only.`);
    setForm({ thrustArea: '', title: '', description: '', uom: '', targetValue: '', targetDate: '', weightage: '10' });
    setSelectedEmps([]);
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Share2 className="w-6 h-6 text-brand-500" />
          Push Shared Goals
        </h1>
        <p className="text-slate-500 mt-1">Deploy departmental KPIs to multiple employees. Title and targets are read-only; employees can only adjust weightage.</p>
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
          <div className="flex items-center gap-2 text-red-700 font-semibold mb-1"><AlertCircle className="w-4 h-4" />Errors</div>
          {errors.map((e, i) => <div key={i} className="text-sm text-red-600">• {e}</div>)}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-100 rounded-xl p-4 mb-5 flex items-center gap-2 text-green-700">
          <CheckCircle className="w-4 h-4" />{success}
        </div>
      )}

      <div className="card mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Goal Definition</h2>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Thrust Area *</label>
            <select className="select" value={form.thrustArea} onChange={e => setForm(f => ({ ...f, thrustArea: e.target.value }))}>
              <option value="">Select…</option>
              {THRUST_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Unit of Measurement *</label>
            <select className="select" value={form.uom} onChange={e => setForm(f => ({ ...f, uom: e.target.value }))}>
              <option value="">Select…</option>
              {UOM_TYPES.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </div>
        </div>
        <div className="mb-4">
          <label className="label">Goal Title *</label>
          <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Zero safety incidents for Q1" />
        </div>
        <div className="mb-4">
          <label className="label">Description</label>
          <textarea className="input resize-none" rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{form.uom === 'timeline' ? 'Target Date *' : 'Target Value'}</label>
            {form.uom === 'timeline' ? (
              <input type="date" className="input" value={form.targetDate} onChange={e => setForm(f => ({ ...f, targetDate: e.target.value }))} />
            ) : (
              <input type="number" className="input" value={form.targetValue} onChange={e => setForm(f => ({ ...f, targetValue: e.target.value }))} placeholder="Enter target" />
            )}
          </div>
          <div>
            <label className="label">Default Weightage (%) — employees may change</label>
            <input type="number" min="10" max="100" className="input" value={form.weightage} onChange={e => setForm(f => ({ ...f, weightage: e.target.value }))} />
          </div>
        </div>
      </div>

      <div className="card mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Select Recipients</h2>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium text-brand-600 cursor-pointer mb-3">
            <input type="checkbox" checked={selectedEmps.length === employees.length} onChange={e => setSelectedEmps(e.target.checked ? employees.map(e => e.id) : [])} />
            Select all employees
          </label>
          {employees.map(emp => (
            <label key={emp.id} className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={selectedEmps.includes(emp.id)} onChange={() => toggleEmp(emp.id)} />
              <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">{emp.name[0]}</div>
              <div>
                <div className="font-medium text-slate-800 text-sm">{emp.name}</div>
                <div className="text-xs text-slate-400">{emp.department}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={handlePush} className="btn-primary">
          <Plus className="w-4 h-4" />
          Push Shared Goal to {selectedEmps.length} Employee(s)
        </button>
      </div>
    </div>
  );
}
