'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, Phone, User as UserIcon, MapPin, ArrowRight, CheckCircle, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ownerService } from '@/lib/owner-service';
import { BrandLogo } from '@/components/BrandLogo';

interface CustomerAuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CustomerAuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}: CustomerAuthModalProps) {
  const router = useRouter();
  const { loginCustomer, registerCustomer, requestOtp, verifyOtp } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [phone, setPhone] = useState('');
  const [ownerOtpStep, setOwnerOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [name, setName] = useState('');
  const [addressLabel, setAddressLabel] = useState('Home');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setOwnerOtpStep(false);
      setOtpCode('');
      setErrorMsg('');
      setInfoMsg('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const isEnteredOwnerPhone = ownerService.isOwnerPhone(phone);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phone.replace(/\D/g, '').slice(-10);
    if (clean.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    // If Owner mobile number is entered, require 6-digit Owner OTP verification
    if (ownerService.isOwnerPhone(clean)) {
      if (!ownerOtpStep) {
        setLoading(true);
        setErrorMsg('');
        setInfoMsg('');
        try {
          const otpRes = await requestOtp(clean);
          if (otpRes.success) {
            setOwnerOtpStep(true);
            setOtpCode('');
            setInfoMsg('Owner number detected. Please enter your 6-digit Owner OTP.');
          } else {
            setErrorMsg(otpRes.error || 'Unable to start Owner verification.');
          }
        } finally {
          setLoading(false);
        }
        return;
      }

      const cleanOtp = otpCode.trim();
      if (cleanOtp.length !== 6) {
        setErrorMsg('Please enter the 6-digit Owner OTP.');
        return;
      }

      setLoading(true);
      setErrorMsg('');
      try {
        const res = await verifyOtp(clean, cleanOtp);
        if (res.success && res.user) {
          onClose();
          router.push('/owner');
        } else {
          setErrorMsg(res.error || 'Invalid Owner OTP.');
        }
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await loginCustomer(clean);
      if (res.success) {
        onClose();
        onSuccess?.();
      } else if (res.notRegistered) {
        setMode('register');
        setInfoMsg('This mobile number is not registered yet. Please register below to continue.');
      } else {
        setErrorMsg(res.error || 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phone.replace(/\D/g, '').slice(-10);
    if (ownerService.isOwnerPhone(clean)) {
      setMode('login');
      setOwnerOtpStep(true);
      setOtpCode('');
      setErrorMsg('');
      setInfoMsg('Owner number detected. Please verify with your 6-digit Owner OTP.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (clean.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!street.trim() || !city.trim()) {
      setErrorMsg('Please enter your delivery address and city.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await registerCustomer({
        name: name.trim(),
        phone: clean,
        address: {
          label: addressLabel.trim() || 'Home',
          fullName: name.trim(),
          phone: clean,
          street: street.trim(),
          city: city.trim(),
          state: stateName.trim() || '-',
          postalCode: postalCode.trim() || '-',
          country: 'India',
        },
      });
      if (res.success) {
        onClose();
        onSuccess?.();
      } else {
        setErrorMsg(res.error || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto font-sans">
      <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-[#DEC49E] overflow-hidden max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#4B2E1E] text-[#F8F1E6] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <div className="text-xs font-semibold text-[#D4AF7A]">
                {ownerOtpStep ? 'TINTOZA Owner Management' : 'TINTOZA Shop'}
              </div>
              <h3 className="text-lg font-bold text-[#F8F1E6]">
                {ownerOtpStep
                  ? 'Owner OTP Verification'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Customer Registration'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F8F1E6] hover:bg-[#382216]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="p-3 bg-[#FAF6F0] border-b border-[#DEC49E] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setOwnerOtpStep(false);
              setOtpCode('');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                : 'bg-white text-[#4B2E1E] border border-[#DEC49E]'
            }`}
          >
            Sign In (Mobile)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setOwnerOtpStep(false);
              setOtpCode('');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-[#4B2E1E] text-[#F8F1E6]'
                : 'bg-white text-[#4B2E1E] border border-[#DEC49E]'
            }`}
          >
            New Registration
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800 flex items-start gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {!ownerOtpStep ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-[#4B2E1E] mb-1.5">
                      Mobile Number *
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-sm font-medium text-[#8C6F54]">+91</span>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, ''));
                          setErrorMsg('');
                        }}
                        placeholder="Enter 10-digit mobile number"
                        className="w-full pl-12 pr-10 py-2.5 bg-[#FAF6F0] border border-[#DEC49E] rounded-xl text-sm text-[#4B2E1E] num-normal"
                        autoFocus
                      />
                      <Phone className="w-4 h-4 text-[#8C6F54] absolute right-3" />
                    </div>
                    <p className="text-xs text-[#8C6F54] mt-1.5">
                      {isEnteredOwnerPhone
                        ? 'Owner mobile number detected — click Continue to verify OTP.'
                        : 'Customers sign in directly with mobile number. Owner mobile requires OTP.'}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-[#4B2E1E] text-[#F8F1E6] rounded-xl text-sm font-semibold hover:bg-[#382216] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>
                      {loading
                        ? 'Please wait...'
                        : isEnteredOwnerPhone
                        ? 'Continue with Owner OTP'
                        : 'Sign In'}
                    </span>
                    {!loading && <ArrowRight className="w-4 h-4 text-[#D4AF7A]" />}
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between text-sm bg-[#FAF6F0] p-3 rounded-xl border border-[#DEC49E]">
                    <span className="text-[#4B2E1E] font-medium num-normal">Owner: +91 {phone}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnerOtpStep(false);
                        setOtpCode('');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className="text-[#4B2E1E] underline text-xs font-semibold hover:text-[#8C6F54]"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#4B2E1E] mb-1.5">
                      6-Digit Owner OTP *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => {
                          setOtpCode(e.target.value.replace(/\D/g, ''));
                          setErrorMsg('');
                        }}
                        placeholder="Enter 6-digit OTP"
                        className="w-full pl-4 pr-10 py-2.5 bg-[#FAF6F0] border border-[#DEC49E] rounded-xl text-base font-semibold tracking-widest text-[#4B2E1E] num-normal"
                        autoFocus
                      />
                      <KeyRound className="w-4 h-4 text-[#8C6F54] absolute right-3 top-3" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-[#4B2E1E] text-[#F8F1E6] rounded-xl text-sm font-semibold hover:bg-[#382216] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#D4AF7A]" />
                    <span>{loading ? 'Verifying...' : 'Verify & Open Owner Portal'}</span>
                  </button>
                </>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Full Name *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full pl-9 pr-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                  <UserIcon className="w-4 h-4 text-[#8C6F54] absolute left-3 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4B2E1E] mb-1">Mobile Number *</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-medium text-[#8C6F54]">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full pl-12 pr-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>

              <div className="pt-1 border-t border-[#E6D5C1]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-[#4B2E1E] flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-[#8C6F54]" />
                    <span>Delivery Address *</span>
                  </span>
                  <input
                    type="text"
                    value={addressLabel}
                    onChange={(e) => setAddressLabel(e.target.value)}
                    placeholder="Label (Home/Work)"
                    className="w-28 px-2 py-1 bg-[#FAF6F0] border border-[#DEC49E] rounded text-xs text-[#4B2E1E]"
                  />
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="House No, Street, Area, Landmark *"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City *"
                      className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                    />
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E]"
                    />
                  </div>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Pincode"
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#DEC49E] rounded-lg text-sm text-[#4B2E1E] num-normal"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#4B2E1E] text-[#F8F1E6] rounded-xl text-sm font-semibold hover:bg-[#382216] disabled:opacity-50"
              >
                {loading ? 'Registering...' : 'Register & Continue'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
