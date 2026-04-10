'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { MapPin, ArrowRight, ChevronLeft } from 'lucide-react';

type AuthStep = 'phone' | 'otp' | 'name';

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center"><div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>}>
      <AuthForm />
    </Suspense>
  );
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectedFrom') || '/';
  const mode = searchParams.get('mode') || 'join';

  const [step, setStep] = useState<AuthStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);

  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const fullPhone = `+91${phone.replace(/\D/g, '')}`;

  async function sendOtp() {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
      options: { channel: 'sms' },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      setStep('otp');
      setCountdown(30);
    }
  }

  async function verifyOtp() {
    setError('');
    if (otp.length !== 6) {
      setError('Enter the 6-digit OTP');
      return;
    }
    setLoading(true);
    const { data, error: err } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: otp,
      type: 'sms',
    });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else if (data.user) {
      // Check if user already has a name
      const existingName = data.user.user_metadata?.name;
      if (existingName) {
        router.replace(redirectTo);
      } else {
        setStep('name');
      }
    }
  }

  async function saveName() {
    setError('');
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({
      data: { name: name.trim() },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      router.replace(redirectTo);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="max-w-md mx-auto w-full px-6 flex flex-col flex-1 py-8">
        {/* Back button */}
        {step !== 'phone' && (
          <button
            onClick={() => { setStep(step === 'name' ? 'otp' : 'phone'); setError(''); }}
            className="flex items-center gap-1 text-gray-500 mb-6 -ml-1 hover:text-gray-700"
          >
            <ChevronLeft size={20} />
            <span className="text-sm">Back</span>
          </button>
        )}

        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
            <MapPin size={20} className="text-white" />
          </div>
          <span className="font-bold text-gray-900 text-2xl">Quorum</span>
        </div>

        {/* Step: Phone */}
        {step === 'phone' && (
          <div className="flex flex-col flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {mode === 'create' ? 'Create your trip' : 'Join the trip'}
            </h1>
            <p className="text-gray-500 mb-8">Enter your mobile number to continue</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number</label>
              <div className="flex items-center border border-gray-300 rounded-2xl overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                <div className="flex items-center gap-2 px-4 py-3.5 border-r border-gray-200 bg-gray-50">
                  <span className="text-base">🇮🇳</span>
                  <span className="text-gray-600 font-medium text-sm">+91</span>
                </div>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="98765 43210"
                  className="flex-1 px-4 py-3.5 text-base outline-none bg-white"
                  autoFocus
                  inputMode="numeric"
                  onKeyDown={e => e.key === 'Enter' && sendOtp()}
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <button
              onClick={sendOtp}
              disabled={loading || phone.replace(/\D/g, '').length !== 10}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-full text-base font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
              {!loading && <ArrowRight size={18} />}
            </button>

            <p className="text-xs text-gray-400 text-center mt-6">
              By continuing, you agree to receive an SMS OTP on the number above.
            </p>
          </div>
        )}

        {/* Step: OTP */}
        {step === 'otp' && (
          <div className="flex flex-col flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Enter OTP</h1>
            <p className="text-gray-500 mb-8">
              Sent to <span className="font-medium text-gray-700">+91 {phone}</span>
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">6-digit code</label>
              <input
                type="text"
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full border border-gray-300 rounded-2xl px-4 py-4 text-xl font-bold tracking-widest text-center outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                autoFocus
                inputMode="numeric"
                onKeyDown={e => e.key === 'Enter' && verifyOtp()}
              />
            </div>

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <button
              onClick={verifyOtp}
              disabled={loading || otp.length !== 6}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-full text-base font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
              {!loading && <ArrowRight size={18} />}
            </button>

            <button
              onClick={() => { sendOtp(); }}
              disabled={countdown > 0}
              className="text-sm text-indigo-600 mt-4 text-center disabled:text-gray-400"
            >
              {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
            </button>
          </div>
        )}

        {/* Step: Name */}
        {step === 'name' && (
          <div className="flex flex-col flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">What should we call you?</h1>
            <p className="text-gray-500 mb-8">Your first name is shown to trip members</p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Priya"
                className="w-full border border-gray-300 rounded-2xl px-4 py-4 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                autoFocus
                onKeyDown={e => e.key === 'Enter' && saveName()}
              />
            </div>

            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <button
              onClick={saveName}
              disabled={loading || !name.trim()}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-4 rounded-full text-base font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Saving...' : "Let's go!"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
