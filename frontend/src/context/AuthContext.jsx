'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api';

const AuthContext = createContext({
  user: null,
  token: null,
  loading: true,
  login: async () => {},
  loginDemo: async () => {},
  register: async () => {},
  updateProfile: () => {},
  logout: () => {},
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('zenspace_token');
      if (storedToken) {
        setToken(storedToken);
        setAuthToken(storedToken);
        const cachedUser = localStorage.getItem('zenspace_user');
        if (cachedUser) {
          try {
            const parsed = JSON.parse(cachedUser);
            if (parsed?.email === 'student@baiust.edu.bd') {
              const migrated = {
                id: parsed.id,
                name: 'Alex Rivera',
                email: 'demo@zenspace.app',
                role: 'Explorer',
                workspace: 'Personal & Study',
              };
              localStorage.setItem('zenspace_user', JSON.stringify(migrated));
              setUser(migrated);
            } else {
              setUser(parsed);
            }
            setLoading(false);
          } catch {
            // ignore
          }
        }
        try {
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 4500)
          );
          const res = await Promise.race([api.getMe(), timeoutPromise]);
          if (res?.success && res?.data) {
            setUser(res.data);
            localStorage.setItem('zenspace_user', JSON.stringify(res.data));
          }
        } catch (err) {
          if (String(err?.message || '').toLowerCase().includes('unauthorized')) {
            setToken(null);
            setUser(null);
            setAuthToken(null);
            localStorage.removeItem('zenspace_user');
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      if (res.success && res.data) {
        const { token: newToken, user: newUser } = res.data;
        setToken(newToken);
        setUser(newUser);
        setAuthToken(newToken);
        localStorage.setItem('zenspace_user', JSON.stringify(newUser));
        return { success: true };
      }
      return { success: false, message: res.message || 'Login failed' };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = async () => {
    return await login('demo@zenspace.app', 'password123');
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await api.register(userData);
      if (res.success && res.data) {
        const { token: newToken, user: newUser } = res.data;
        setToken(newToken);
        setUser(newUser);
        setAuthToken(newToken);
        localStorage.setItem('zenspace_user', JSON.stringify(newUser));
        return { success: true };
      }
      return { success: false, message: res.message || 'Registration failed' };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = (updates) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...updates };
      if (typeof window !== 'undefined') {
        localStorage.setItem('zenspace_user', JSON.stringify(next));
      }
      return next;
    });
    api.updateProfile(updates).catch(() => {});
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('zenspace_user');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginDemo,
        register,
        updateProfile,
        logout,
        isAuthenticated: Boolean(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
