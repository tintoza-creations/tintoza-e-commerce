'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, ShippingAddress } from '@/types';
import { ownerService } from '@/lib/owner-service';

interface AuthContextType {
  user: User | null;
  authToken: string | null;
  authChecked: boolean;
  isLoggedIn: boolean;
  isOwner: boolean;
  isCustomer: boolean;
  // Owner Auth
  requestOtp: (phone: string) => Promise<{ success: boolean; role?: string; error?: string }>;
  verifyOtp: (phone: string, otp: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  // Customer Auth (mobile-only login + registration + non-expiring token until logout)
  loginCustomer: (phone: string) => Promise<{ success: boolean; user?: User; notRegistered?: boolean; error?: string }>;
  registerCustomer: (input: {
    name: string;
    phone: string;
    address: Omit<ShippingAddress, 'id' | 'isDefault'>;
  }) => Promise<{ success: boolean; user?: User; error?: string }>;
  // Customer Multiple Delivery Addresses
  addDeliveryAddress: (addr: Omit<ShippingAddress, 'id'>) => Promise<ShippingAddress[]>;
  removeDeliveryAddress: (addrId: string) => Promise<ShippingAddress[]>;
  setDefaultDeliveryAddress: (addrId: string) => Promise<ShippingAddress[]>;
  // Logout (explicitly expires/clears token)
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'tintoza_auth_token';
const USER_KEY = 'tintoza_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Restore persistent session — token never expires automatically; only cleared on logout
  useEffect(() => {
    const loadSession = async () => {
      try {
        const savedUser = localStorage.getItem(USER_KEY);
        const savedToken = localStorage.getItem(TOKEN_KEY);

        if (savedUser) {
          const parsed: User = JSON.parse(savedUser);
          if (parsed && parsed.role === 'owner' && parsed.phone === '8300602443') {
            setUser(parsed);
            setAuthToken(savedToken || 'owner_session');
          } else if (parsed && parsed.role === 'customer' && savedToken) {
            setUser(parsed);
            setAuthToken(savedToken);
            // Sync latest addresses from Supabase
            const fresh = await ownerService.refreshCustomerProfile(parsed.id);
            if (fresh) {
              setUser(fresh);
              localStorage.setItem(USER_KEY, JSON.stringify(fresh));
            }
          } else {
            localStorage.removeItem(USER_KEY);
            localStorage.removeItem(TOKEN_KEY);
          }
        }
      } catch (e) {
        console.error('Error loading session', e);
      } finally {
        setAuthChecked(true);
      }
    };
    loadSession();
  }, []);

  const requestOtp = async (phone: string) => {
    return ownerService.sendOwnerOtp(phone);
  };

  const verifyOtp = async (phone: string, otp: string) => {
    const data = await ownerService.verifyOwnerOtp(phone, otp);
    if (data.success && data.user && data.user.role === 'owner') {
      const token = `owner_${Date.now()}`;
      setUser(data.user);
      setAuthToken(token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      localStorage.setItem(TOKEN_KEY, token);
      return { success: true, user: data.user };
    }
    return { success: false, error: data.error || 'Invalid OTP' };
  };

  const loginCustomer = async (phone: string) => {
    const res = await ownerService.loginCustomerByPhone(phone);
    if (res.success && res.user && res.token) {
      setUser(res.user);
      setAuthToken(res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      localStorage.setItem(TOKEN_KEY, res.token);
      return { success: true, user: res.user };
    }
    return { success: false, notRegistered: res.notRegistered, error: res.error };
  };

  const registerCustomer = async (input: {
    name: string;
    phone: string;
    address: Omit<ShippingAddress, 'id' | 'isDefault'>;
  }) => {
    const res = await ownerService.registerCustomer(input);
    if (res.success && res.user && res.token) {
      setUser(res.user);
      setAuthToken(res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      localStorage.setItem(TOKEN_KEY, res.token);
      return { success: true, user: res.user };
    }
    return { success: false, error: res.error };
  };

  const addDeliveryAddress = async (addr: Omit<ShippingAddress, 'id'>) => {
    if (!user || user.role !== 'customer') return [];
    const current = user.addresses || [];
    const newAddr: ShippingAddress = {
      ...addr,
      id: `addr-${Date.now()}`,
      isDefault: addr.isDefault || current.length === 0
    };
    const nextList = newAddr.isDefault
      ? [...current.map((a) => ({ ...a, isDefault: false })), newAddr]
      : [...current, newAddr];

    const saved = await ownerService.saveCustomerAddresses(user.id, nextList);
    const updatedUser = { ...user, addresses: saved };
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    return saved;
  };

  const removeDeliveryAddress = async (addrId: string) => {
    if (!user || user.role !== 'customer') return [];
    const remaining = (user.addresses || []).filter((a) => a.id !== addrId);
    if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    const saved = await ownerService.saveCustomerAddresses(user.id, remaining);
    const updatedUser = { ...user, addresses: saved };
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    return saved;
  };

  const setDefaultDeliveryAddress = async (addrId: string) => {
    if (!user || user.role !== 'customer') return [];
    const updated = (user.addresses || []).map((a) => ({
      ...a,
      isDefault: a.id === addrId
    }));
    const saved = await ownerService.saveCustomerAddresses(user.id, updated);
    const updatedUser = { ...user, addresses: saved };
    setUser(updatedUser);
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    return saved;
  };

  // Explicit logout — only time token is expired/removed
  const logout = () => {
    const wasOwner = user?.role === 'owner';
    setUser(null);
    setAuthToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    if (typeof window !== 'undefined' && wasOwner && window.location.pathname.startsWith('/owner')) {
      window.location.href = '/owner';
    }
  };

  const isOwner = user?.role === 'owner' && user?.phone === '8300602443';
  const isCustomer = user?.role === 'customer' && !!authToken;

  return (
    <AuthContext.Provider
      value={{
        user,
        authToken,
        authChecked,
        isLoggedIn: !!user,
        isOwner,
        isCustomer,
        requestOtp,
        verifyOtp,
        loginCustomer,
        registerCustomer,
        addDeliveryAddress,
        removeDeliveryAddress,
        setDefaultDeliveryAddress,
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
