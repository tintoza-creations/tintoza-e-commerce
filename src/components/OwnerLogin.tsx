'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, KeyRound, ShieldCheck, ArrowRight, CheckCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function OwnerLogin() {
  const router = useRouter();
  const { requestOtp, verifyOtp } = useAuth();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phoneNumber.replace(/\D/g, '').slice(-10);
    if (!clean || clean.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await requestOtp(clean);
      if (res.success) {
        setStep('otp');
        setSuccessMsg(`Verification code sent to +91 ${clean}`);
      } else {
        setErrorMsg(res.error || 'Failed to send verification code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      setErrorMsg('Please enter a valid 6-digit verification code');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await verifyOtp(phoneNumber, cleanOtp);
      if (res.success && res.user) {
        setSuccessMsg('Owner verified. Opening management portal...');
        router.push('/owner');
      } else {
        setErrorMsg(res.error || 'Invalid verification code');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-900 text-white">
          <div className="text-xs font-semibold text-slate-300">TINTOZA Studio Management</div>
          <h1 className="text-xl font-bold text-white mt-1">Owner Sign In</h1>
          <p className="text-sm text-slate-300 mt-1">
            Sign in to manage inventory, item counts, orders, expenses, and accounts.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Owner Mobile Number
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-medium text-slate-600">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value.replace(/\D/g, ''));
                      setErrorMsg('');
                    }}
                    placeholder="Enter 10-digit mobile number"
                    className="w-full pl-12 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    autoFocus
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute right-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{loading ? 'Sending OTP...' : 'Continue with OTP'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between text-sm bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-slate-700 font-medium">Mobile: +91 {phoneNumber}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtpCode('');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-slate-900 underline text-xs font-medium"
                >
                  Change
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  6-Digit OTP
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, ''));
                      setErrorMsg('');
                    }}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-4 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg text-base font-semibold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    autoFocus
                  />
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{loading ? 'Verifying...' : 'Sign In as Owner'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
