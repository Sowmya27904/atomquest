import { createContext, useContext, useState, useEffect } from 'react';
import { userService } from '../services/goalService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('aq_session');
    if (stored) {
      const u = userService.getById(stored);
      if (u) setUser(u);
    }
    setLoading(false);
  }, []);

  const login = (email) => {
    const u = userService.login(email);
    if (u) {
      setUser(u);
      localStorage.setItem('aq_session', u.id);
      return u;
    }
    return null;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('aq_session');
  };

  const switchUser = (userId) => {
    const u = userService.getById(userId);
    if (u) {
      setUser(u);
      localStorage.setItem('aq_session', u.id);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, switchUser, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
