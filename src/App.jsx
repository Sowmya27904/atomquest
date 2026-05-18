import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Layout from './components/Layout';
import EmployeeDashboard from './pages/employee/Dashboard';
import GoalSheet from './pages/employee/GoalSheet';
import ManagerDashboard from './pages/manager/Dashboard';
import ApprovalDetail from './pages/manager/ApprovalDetail';
import CheckinView from './pages/manager/CheckinView';
import AdminDashboard from './pages/admin/Dashboard';
import AuditLog from './pages/admin/AuditLog';
import Reports from './pages/admin/Reports';
import SharedGoals from './pages/admin/SharedGoals';
import CycleConfig from './pages/admin/CycleConfig';

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function RoleHome() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'employee') return <Navigate to="/employee" replace />;
  if (user.role === 'manager') return <Navigate to="/manager" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<RoleHome />} />

            {/* Employee */}
            <Route path="employee" element={<ProtectedRoute roles={['employee']}><EmployeeDashboard /></ProtectedRoute>} />
            <Route path="employee/goals" element={<ProtectedRoute roles={['employee']}><GoalSheet /></ProtectedRoute>} />
            <Route path="employee/goals/:sheetId" element={<ProtectedRoute roles={['employee']}><GoalSheet /></ProtectedRoute>} />

            {/* Manager */}
            <Route path="manager" element={<ProtectedRoute roles={['manager']}><ManagerDashboard /></ProtectedRoute>} />
            <Route path="manager/approval/:sheetId" element={<ProtectedRoute roles={['manager']}><ApprovalDetail /></ProtectedRoute>} />
            <Route path="manager/checkin/:sheetId" element={<ProtectedRoute roles={['manager']}><CheckinView /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="admin/audit" element={<ProtectedRoute roles={['admin']}><AuditLog /></ProtectedRoute>} />
            <Route path="admin/reports" element={<ProtectedRoute roles={['admin']}><Reports /></ProtectedRoute>} />
            <Route path="admin/shared-goals" element={<ProtectedRoute roles={['admin']}><SharedGoals /></ProtectedRoute>} />
            <Route path="admin/cycle" element={<ProtectedRoute roles={['admin']}><CycleConfig /></ProtectedRoute>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
