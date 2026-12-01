'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types';
import { ownerService } from '@/lib/owner-service';

interface AuthContextType {
  user: User | null;
  authChecked: boolean;
  isLoggedIn: boolean;
  isOwner: boolean;
  requestOtp: (phone: string) => Promise<{ success: boolean; role?: string; error?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('tintoza_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed && parsed.role === 'owner' && parsed.phone === '8300602443') {
          setUser(parsed);
        } else {
          localStorage.removeItem('tintoza_user');
          setUser(null);
        }
      }
    } catch (e) {
      console.error('Error loading owner session', e);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const requestOtp = async (phone: string) => {
    return ownerService.sendOwnerOtp(phone);
  };

  const verifyOtp = async (phone: string, otp: string) => {
    const data = await ownerService.verifyOwnerOtp(phone, otp);
    if (data.success && data.user && data.user.role === 'owner') {
      setUser(data.user);
      localStorage.setItem('tintoza_user', JSON.stringify(data.user));
      return { success: true, user: data.user };
    }
    return { success: false, error: data.error || 'Invalid OTP' };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('tintoza_user');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.location.href = '/';
    }
  };

  const isOwner = user?.role === 'owner';

  return (
    <AuthContext.Provider
      value={{
        user,
        authChecked,
        isLoggedIn: !!user,
        isOwner,
        requestOtp,
        verifyOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
