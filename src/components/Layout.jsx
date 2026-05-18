import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/goalService';
import { useState } from 'react';
import {
  Target, LayoutDashboard, CheckSquare, ClipboardList,
  Settings, FileText, Share2, BarChart2, LogOut,
  ChevronDown, Users, Shield, RefreshCw
} from 'lucide-react';

const navConfig = {
  employee: [
    { to: '/employee', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/employee/goals', label: 'My Goal Sheet', icon: Target },
  ],
  manager: [
    { to: '/manager', label: 'Team Dashboard', icon: LayoutDashboard, end: true },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/cycle', label: 'Cycle Config', icon: Settings },
    { to: '/admin/shared-goals', label: 'Shared Goals', icon: Share2 },
    { to: '/admin/reports', label: 'Reports & Export', icon: BarChart2 },
    { to: '/admin/audit', label: 'Audit Log', icon: FileText },
  ],
};

const roleBadge = {
  employee: { label: 'Employee', color: 'bg-teal-100 text-teal-700' },
  manager: { label: 'Manager', color: 'bg-purple-100 text-purple-700' },
  admin: { label: 'Admin / HR', color: 'bg-red-100 text-red-700' },
};

export default function Layout() {
  const { user, logout, switchUser } = useAuth();
  const navigate = useNavigate();
  const [showSwitch, setShowSwitch] = useState(false);
  const allUsers = userService.getAll();

  const handleLogout = () => { logout(); navigate('/login'); };
  const nav = navConfig[user?.role] || [];
  const badge = roleBadge[user?.role] || {};

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-100 flex flex-col shrink-0">
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <Target className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800 leading-none">AtomQuest</div>
            <div className="text-xs text-slate-400 mt-0.5">Goal Portal</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {nav.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User Panel */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 text-sm font-bold">
              {user?.name?.[0]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-slate-800 truncate">{user?.name}</div>
              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${badge.color}`}>{badge.label}</span>
            </div>
          </div>

          {/* Demo: quick switch */}
          <button
            onClick={() => setShowSwitch(s => !s)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors mb-1"
          >
            <RefreshCw className="w-3 h-3" />
            Switch Demo User
            <ChevronDown className={`w-3 h-3 ml-auto transition-transform ${showSwitch ? 'rotate-180' : ''}`} />
          </button>
          {showSwitch && (
            <div className="bg-slate-50 rounded-lg p-2 mb-2 space-y-1 max-h-48 overflow-y-auto">
              {allUsers.map(u => (
                <button
                  key={u.id}
                  onClick={() => { switchUser(u.id); setShowSwitch(false); navigate('/'); }}
                  className={`w-full text-left px-2 py-1.5 text-xs rounded hover:bg-white transition-colors ${u.id === user?.id ? 'font-semibold text-brand-700' : 'text-slate-600'}`}
                >
                  {u.name} <span className="text-slate-400">({u.role})</span>
                </button>
              ))}
            </div>
          )}

          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut className="w-3 h-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
