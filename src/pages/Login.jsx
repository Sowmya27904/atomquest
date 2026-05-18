import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Target, LogIn, AlertCircle } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { email: 'priya@atomquest.in', label: 'Priya Sharma', role: 'Employee' },
  { email: 'rahul@atomquest.in', label: 'Rahul Verma', role: 'Employee' },
  { email: 'vikram@atomquest.in', label: 'Vikram Mehta', role: 'Manager' },
  { email: 'sneha@atomquest.in', label: 'Sneha Patel', role: 'Manager' },
  { email: 'admin@atomquest.in', label: 'HR Admin', role: 'Admin' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    const user = login(email.trim());
    if (!user) { setError('No account found with that email.'); return; }
    navigate('/');
  };

  const quickLogin = (e) => {
    const user = login(e);
    if (user) navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-600 mb-4 shadow-lg">
            <Target className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">AtomQuest</h1>
          <p className="text-slate-500 mt-1">Goal Setting & Tracking Portal</p>
        </div>

        {/* Login Card */}
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-800 mb-1">Sign In</h2>
          <p className="text-sm text-slate-500 mb-6">Enter your work email to continue</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                className="input"
                placeholder="you@atomquest.in"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(''); }}
                autoFocus
              />
            </div>
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
            <button type="submit" className="btn-primary w-full justify-center py-2.5">
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Demo Accounts — click to login instantly</p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map(a => (
                <button
                  key={a.email}
                  onClick={() => quickLogin(a.email)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-100 hover:border-brand-200 hover:bg-brand-50 transition-colors group"
                >
                  <div className="text-left">
                    <div className="text-sm font-medium text-slate-700 group-hover:text-brand-700">{a.label}</div>
                    <div className="text-xs text-slate-400">{a.email}</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    a.role === 'Admin' ? 'bg-red-100 text-red-700'
                    : a.role === 'Manager' ? 'bg-purple-100 text-purple-700'
                    : 'bg-teal-100 text-teal-700'
                  }`}>{a.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">AtomQuest Hackathon 1.0 — Demo Build</p>
      </div>
    </div>
  );
}
