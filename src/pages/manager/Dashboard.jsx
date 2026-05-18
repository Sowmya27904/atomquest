import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { goalService, userService, cycleService, computeScore, QUARTERS } from '../../services/goalService';
import {
  Users, CheckCircle, Clock, AlertTriangle, ClipboardCheck,
  MessageSquare, ChevronRight, TrendingUp
} from 'lucide-react';

const statusConfig = {
  draft: { label: 'Draft', color: 'bg-slate-100 text-slate-600' },
  submitted: { label: 'Pending Approval', color: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Returned', color: 'bg-red-100 text-red-700' },
};

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [team, setTeam] = useState([]);
  const [sheets, setSheets] = useState([]);
  const [cycle, setCycle] = useState({});

  useEffect(() => {
    const members = userService.getTeam(user.id);
    setTeam(members);
    const teamSheets = goalService.getByManager(user.id);
    setSheets(teamSheets);
    setCycle(cycleService.get());
  }, [user.id]);

  const quarter = cycle.activeQuarter || 'q1';
  const quarterLabel = QUARTERS.find(q => q.id === quarter)?.label || 'Q1';

  const pending = sheets.filter(s => s.status === 'submitted');
  const approved = sheets.filter(s => s.status === 'approved');
  const notSubmitted = team.filter(m => !sheets.find(s => s.employeeId === m.id && s.status !== 'rejected'));

  const checkinDone = sheets.filter(s => s.status === 'approved' && s.checkinComments?.[quarter]);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Team Dashboard</h1>
        <p className="text-slate-500 mt-1">{user.department} · {team.length} direct reports · {quarterLabel}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div className="card">
          <Users className="w-5 h-5 text-brand-400 mb-2" />
          <div className="text-2xl font-bold">{team.length}</div>
          <div className="text-sm text-slate-500">Team members</div>
        </div>
        <div className="card">
          <Clock className="w-5 h-5 text-amber-400 mb-2" />
          <div className="text-2xl font-bold text-amber-600">{pending.length}</div>
          <div className="text-sm text-slate-500">Pending approval</div>
        </div>
        <div className="card">
          <CheckCircle className="w-5 h-5 text-green-400 mb-2" />
          <div className="text-2xl font-bold text-green-600">{approved.length}</div>
          <div className="text-sm text-slate-500">Approved</div>
        </div>
        <div className="card">
          <MessageSquare className="w-5 h-5 text-purple-400 mb-2" />
          <div className="text-2xl font-bold text-purple-600">{checkinDone.length}</div>
          <div className="text-sm text-slate-500">Check-ins done</div>
        </div>
      </div>

      {/* Pending Approvals */}
      {pending.length > 0 && (
        <div className="card mb-6">
          <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-amber-500" />
            Pending Approvals
            <span className="ml-1 bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full font-bold">{pending.length}</span>
          </h2>
          <div className="space-y-3">
            {pending.map(sheet => {
              const emp = userService.getById(sheet.employeeId);
              return (
                <div key={sheet.id} className="flex items-center justify-between p-4 bg-amber-50 border border-amber-100 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center font-bold text-sm">
                      {emp?.name?.[0]}
                    </div>
                    <div>
                      <div className="font-medium text-slate-800">{emp?.name}</div>
                      <div className="text-xs text-slate-500">{sheet.goals.length} goals · Submitted {new Date(sheet.submittedAt).toLocaleDateString('en-IN')}</div>
                    </div>
                  </div>
                  <Link to={`/manager/approval/${sheet.id}`} className="btn-primary text-xs">
                    Review & Approve
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Status Table */}
      <div className="card">
        <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-brand-500" />
          Team Goal Status — {quarterLabel}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left py-3 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Employee</th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Goals</th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Status</th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Score</th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Check-in</th>
                <th className="py-3 px-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {team.map(member => {
                const sheet = sheets.find(s => s.employeeId === member.id && s.status !== 'rejected');
                const checkin = sheet?.checkinComments?.[quarter];
                const overallScore = sheet?.goals?.length
                  ? sheet.goals.reduce((acc, g) => {
                      const ach = g.achievements?.[quarter] || {};
                      const s = computeScore(g, ach);
                      return acc + (s !== null ? (s * Number(g.weightage)) / 100 : 0);
                    }, 0)
                  : null;

                return (
                  <tr key={member.id} className="hover:bg-slate-50">
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">{member.name[0]}</div>
                        <div>
                          <div className="font-medium text-slate-800">{member.name}</div>
                          <div className="text-xs text-slate-400">{member.department}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center">
                      <span className="font-medium text-slate-700">{sheet?.goals?.length || 0}</span>
                    </td>
                    <td className="py-3 px-2 text-center">
                      {sheet ? (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusConfig[sheet.status]?.color}`}>
                          {statusConfig[sheet.status]?.label}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">No goals</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center">
                      {overallScore !== null ? (
                        <span className={`font-semibold ${overallScore >= 80 ? 'text-green-600' : overallScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                          {Math.round(overallScore)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3 px-2 text-center">
                      {checkin ? (
                        <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                      ) : sheet?.status === 'approved' ? (
                        <Clock className="w-4 h-4 text-amber-400 mx-auto" />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right">
                      {sheet?.status === 'approved' && (
                        <Link to={`/manager/checkin/${sheet.id}`} className="text-xs text-brand-600 hover:text-brand-800 font-medium">
                          {checkin ? 'View Check-in' : 'Do Check-in'} →
                        </Link>
                      )}
                      {sheet?.status === 'submitted' && (
                        <Link to={`/manager/approval/${sheet.id}`} className="text-xs text-amber-600 hover:text-amber-800 font-medium">
                          Review →
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {notSubmitted.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <strong className="text-slate-700">{notSubmitted.length} member(s)</strong> have not yet submitted their goals:
              {notSubmitted.map(m => <span key={m.id} className="ml-1 text-slate-600 font-medium">{m.name}</span>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
