'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  authApi,
  getAuthToken,
  getStoredUser,
  hasAuthToken,
  removeAuthToken,
  setAuthToken,
  setStoredUser,
} from '@/lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, returnUrl?: string) => Promise<void>;
  demoLogin: (returnUrl?: string) => Promise<void>;
  register: (name: string, email: string, password: string, returnUrl?: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const syncAuthState = useCallback(() => {
    if (typeof window === 'undefined') return;
    const storedToken = getAuthToken();
    const storedUser = getStoredUser();

    if (storedToken && storedUser && storedToken !== 'undefined' && storedToken !== 'null') {
      setToken(storedToken);
      setUser(storedUser);
    } else {
      setToken(null);
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    syncAuthState();

    const handleAuthChange = () => {
      syncAuthState();
    };

    const handleAuthExpired = (e?: any) => {
      setToken(null);
      setUser(null);
      setIsLoading(false);
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        if (currentPath !== '/login' && currentPath !== '/register' && currentPath !== '/') {
          router.push(`/login?sessionExpired=true&returnUrl=${encodeURIComponent(currentPath)}`);
        }
      }
    };

    window.addEventListener('ai_career_auth_change', handleAuthChange);
    window.addEventListener('ai_career_auth_expired', handleAuthExpired);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('ai_career_auth_change', handleAuthChange);
      window.removeEventListener('ai_career_auth_expired', handleAuthExpired);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [syncAuthState, router]);

  const login = async (email: string, password: string, returnUrl?: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login(email, password);
      setToken(res.token);
      setUser(res.user);
      if (returnUrl) {
        router.push(returnUrl);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const demoLogin = async (returnUrl?: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.demoLogin();
      setToken(res.token);
      setUser(res.user);
      if (returnUrl) {
        router.push(returnUrl);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string, returnUrl?: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.register(name, email, password);
      setToken(res.token);
      setUser(res.user);
      if (returnUrl) {
        router.push(returnUrl);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authApi.logout();
    setToken(null);
    setUser(null);
    router.push('/login');
  };

  const refreshUser = async () => {
    if (!hasAuthToken()) return;
    try {
      const profile = await authApi.getProfile();
      if (profile?.user) {
        setUser(profile.user);
        setStoredUser(profile.user);
      }
    } catch {
      // Ignored if expired
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isLoading,
    login,
    demoLogin,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
