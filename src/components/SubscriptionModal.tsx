import React from 'react';
import { X, Zap, Shield, Check, Award, Star } from 'lucide-react';
import { PRO_PRICE_TEXT, setProUserStatus } from '../lib/subscription';
import { playSuccessSound, playClickSound } from '../lib/audio';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubscribed?: () => void;
}

export function SubscriptionModal({ isOpen, onClose, onSubscribed }: SubscriptionModalProps) {
  if (!isOpen) return null;

  const handleSubscribe = () => {
    playSuccessSound();
    setProUserStatus(true);
    if (onSubscribed) {
      onSubscribed();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-neutral-200 relative overflow-hidden space-y-5">
        {/* Top Header decoration */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600" />

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl shadow-xs">
              <Zap className="w-5 h-5 fill-amber-500 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-black text-neutral-900">ShiftGuard Pro Subscription</h3>
              <p className="text-[11px] text-neutral-500">Unlock full intelligence, payroll & unlimited patrols</p>
            </div>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pricing Card */}
        <div className="bg-neutral-900 text-white p-4 rounded-2xl space-y-3 relative overflow-hidden shadow-md">
          <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-amber-500/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400 flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>ShiftGuard Pro Access</span>
            </span>
            <span className="text-xs bg-amber-400 text-neutral-950 font-black px-2.5 py-0.5 rounded-full">
              BEST VALUE
            </span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-white">{PRO_PRICE_TEXT}</span>
            <span className="text-xs text-neutral-400">/ month</span>
          </div>

          <p className="text-[11px] text-neutral-300">
            Cancel anytime. Instantly unlocks all professional features across all your mobile guard operations.
          </p>
        </div>

        {/* Features List */}
        <div className="space-y-2.5 text-xs text-neutral-700">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span>Unlimited Shifts & Patrol Clock Points (No 5-item limit)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span>Live Security Industry Intelligence & Regional News Feeds</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span>Complete Monthly Payroll Calculation & Overtime Multipliers</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
            <span>Unlimited Evidence Photos & Official Document Vault Storage</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={handleSubscribe}
            className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 text-neutral-950 font-black rounded-2xl text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4 fill-neutral-950" />
            <span>Unlock ShiftGuard Pro Now</span>
          </button>

          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl text-xs transition-colors"
          >
            Continue with Free Trial
          </button>
        </div>
      </div>
    </div>
  );
}
