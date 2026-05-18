import { useState } from 'react';
import { auditService, userService } from '../../services/goalService';
import { FileText, Search } from 'lucide-react';

const actionColors = {
  GOAL_CREATED: 'bg-blue-100 text-blue-700',
  GOAL_UPDATED: 'bg-amber-100 text-amber-700',
  GOAL_SUBMITTED: 'bg-purple-100 text-purple-700',
  GOAL_APPROVED: 'bg-green-100 text-green-700',
  GOAL_REJECTED: 'bg-red-100 text-red-700',
  GOAL_UNLOCKED: 'bg-orange-100 text-orange-700',
  ACHIEVEMENT_SAVED: 'bg-teal-100 text-teal-700',
  CHECKIN_COMMENT: 'bg-indigo-100 text-indigo-700',
  CYCLE_UPDATED: 'bg-slate-100 text-slate-600',
  SHARED_GOAL_PUSHED: 'bg-pink-100 text-pink-700',
  USER_UPDATE: 'bg-slate-100 text-slate-600',
};

export default function AuditLog() {
  const [search, setSearch] = useState('');
  const logs = auditService.getAll();
  const users = userService.getAll();

  const filtered = logs.filter(l => {
    const user = users.find(u => u.id === l.userId);
    const q = search.toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || user?.name.toLowerCase().includes(q) || l.entityId.toLowerCase().includes(q);
  });

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-6 h-6 text-brand-500" />
            Audit Log
          </h1>
          <p className="text-slate-500 mt-1">All system changes — {logs.length} entries</p>
        </div>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input pl-9" placeholder="Search by action, user, or entity…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              {['Timestamp', 'User', 'Action', 'Entity ID', 'Details'].map(h => (
                <th key={h} className="pb-3 px-2 text-xs font-semibold text-slate-400 uppercase text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">No entries found</td></tr>
            )}
            {filtered.map(log => {
              const user = users.find(u => u.id === log.userId);
              return (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-3 px-2 text-xs text-slate-400 whitespace-nowrap">
                    {new Date(log.ts).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="py-3 px-2">
                    <div className="font-medium text-slate-700">{user?.name || log.userId}</div>
                    <div className="text-xs text-slate-400 capitalize">{user?.role}</div>
                  </td>
                  <td className="py-3 px-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${actionColors[log.action] || 'bg-slate-100 text-slate-600'}`}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-xs text-slate-400 font-mono">{log.entityId?.slice(0, 12)}…</td>
                  <td className="py-3 px-2 text-xs text-slate-500 max-w-48">
                    <div className="truncate">{JSON.stringify(log.details)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
