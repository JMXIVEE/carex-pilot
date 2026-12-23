import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, fetchCsrf } from '../lib/api';

const AuthContext = createContext(null);

export function dashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'caretaker') return '/caretaker';
  return '/patient';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [mockBanner, setMockBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      if (data.mockBanner) setMockBanner(data.mockBanner);
      return data.user;
    } catch {
      setUser(null);
      try {
        const csrf = await fetchCsrf();
        if (csrf?.mockBanner) setMockBanner(csrf.mockBanner);
      } catch {
        // Server unreachable handled gracefully
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (payload) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body: payload });
    setUser(data.user);
    if (data.mockBanner) setMockBanner(data.mockBanner);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    return apiRequest('/auth/register', { method: 'POST', body: payload });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, mockBanner, loading, login, register, logout, refreshSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
