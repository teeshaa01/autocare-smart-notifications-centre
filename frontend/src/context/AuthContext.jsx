import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCurrentUser, loginUser, registerUser } from '../services/authService';
import { disconnectSocket } from '../services/socket';
import { getErrorMessage } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('autocare_token'));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('autocare_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem('autocare_token')));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('autocare_token', nextToken);
    localStorage.setItem('autocare_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('autocare_token');
    localStorage.removeItem('autocare_user');
    disconnectSocket();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (!token) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const freshUser = await fetchCurrentUser();
        if (active) {
          setUser(freshUser);
          localStorage.setItem('autocare_user', JSON.stringify(freshUser));
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setInitializing(false);
      }
    }

    verifySession();

    const handleUnauthorized = () => logout();
    window.addEventListener('autocare:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('autocare:unauthorized', handleUnauthorized);
    };
  }, [token, logout]);

  const login = useCallback(
    async (credentials) => {
      try {
        const data = await loginUser(credentials);
        persistSession(data.token, data.user);
        return data.user;
      } catch (err) {
        throw new Error(getErrorMessage(err, 'Login failed. Please check your credentials.'));
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      try {
        const data = await registerUser(payload);
        persistSession(data.token, data.user);
        return data.user;
      } catch (err) {
        throw new Error(getErrorMessage(err, 'Registration failed. Please try again.'));
      }
    },
    [persistSession]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      initializing,
      login,
      register,
      logout,
    }),
    [token, user, initializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
