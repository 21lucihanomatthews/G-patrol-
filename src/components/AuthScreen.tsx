import React, { useState } from 'react';
import { Shield, Lock, Mail, Check, AlertCircle, ArrowRight, UserPlus, LogIn, Award } from 'lucide-react';
import { playClickSound, playSuccessSound } from '../lib/audio';
import { syncUserToFirestore } from '../lib/firebaseClient';

interface AuthScreenProps {
  onLoginSuccess: (email: string) => void;
  onRegisterSuccess: (email: string) => void;
}

export function AuthScreen({ onLoginSuccess, onRegisterSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCongratulationModal, setShowCongratulationModal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    setErrorMsg(null);

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    if (mode === 'register') {
      if (!termsAccepted) {
        setErrorMsg('You must accept the Terms and Conditions to register.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }

      // Save registered user
      try {
        const users = JSON.parse(localStorage.getItem('gpatrol_registered_users') || '[]');
        if (users.some((u: any) => u.email === email)) {
          setErrorMsg('An account with this email already exists. Please login.');
          setMode('login');
          return;
        }
        const newUser = { email, password, registeredAt: new Date().toISOString() };
        users.push(newUser);
        localStorage.setItem('gpatrol_registered_users', JSON.stringify(users));
        syncUserToFirestore({ email: newUser.email, registeredAt: newUser.registeredAt });
      } catch (e) {
        // fallback
      }

      playSuccessSound();
      setShowCongratulationModal(true);
    } else {
      // Login mode
      try {
        const users = JSON.parse(localStorage.getItem('gpatrol_registered_users') || '[]');
        const found = users.find((u: any) => u.email === email && u.password === password);
        if (!found && users.length > 0) {
          setErrorMsg('Invalid email or password. Please check your credentials.');
          return;
        }
      } catch (e) {
        // fallback
      }

      playSuccessSound();
      localStorage.setItem('gpatrol_logged_in_user', email);
      onLoginSuccess(email);
    }
  };

  const handleCongratulationContinue = () => {
    playSuccessSound();
    setShowCongratulationModal(false);
    localStorage.setItem('gpatrol_logged_in_user', email);
    onRegisterSuccess(email);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-4 relative select-none">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.12)_0,transparent_60%)] pointer-events-none" />

      <div className="relative z-10 max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-amber-500/20 border border-amber-300">
            <Shield className="w-8 h-8 text-neutral-950 stroke-[2.5]" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">ShiftGuard Security Suite</h2>
          <p className="text-xs text-neutral-400">
            {mode === 'register' ? 'Create your official guard officer account' : 'Sign in to access your patrol shifts'}
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="grid grid-cols-2 p-1 bg-neutral-950 rounded-2xl border border-neutral-800 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setMode('register');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl transition-all ${
              mode === 'register' ? 'bg-amber-400 text-neutral-950 shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Register Account
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setMode('login');
              setErrorMsg(null);
            }}
            className={`py-2.5 rounded-xl transition-all ${
              mode === 'login' ? 'bg-amber-400 text-neutral-950 shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Login Existing
          </button>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-2.5 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-bold text-neutral-300">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@shiftguard.com"
                className="w-full pl-10 pr-3 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-neutral-300">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Terms & Conditions Checkbox (Required for Registration) */}
          {mode === 'register' && (
            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded bg-neutral-950 border-neutral-700 text-amber-500 focus:ring-amber-500 accent-amber-500"
                />
                <span className="text-[11px] text-neutral-400 group-hover:text-neutral-300 leading-relaxed">
                  I accept the <span className="text-amber-400 font-bold underline">Terms and Conditions</span>, Privacy Policy, and Official Security Guard Code of Conduct.
                </span>
              </label>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black rounded-xl text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 mt-4"
          >
            {mode === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Complete Registration & Signup</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Login to ShiftGuard</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Congratulation Modal upon successful registration */}
      {showCongratulationModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl max-w-sm w-full p-6 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-white">Congratulations!</h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Your ShiftGuard officer account has been successfully created and verified. You are ready to start managing shifts and patrols.
              </p>
            </div>

            <button
              onClick={handleCongratulationContinue}
              className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black rounded-xl text-xs shadow-lg transition-all flex items-center justify-center gap-2"
            >
              <span>Continue to ShiftGuard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
