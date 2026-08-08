import React, { useState, useEffect } from 'react';
import { Zap, Clock, ArrowRight, X } from 'lucide-react';
import { isProUser, PRO_PRICE_TEXT, getTrialDaysRemaining, FREE_LIMITS } from '../lib/subscription';
import { playClickSound } from '../lib/audio';

interface UpgradeBannerProps {
  onOpenUpgradeModal: (reason?: string) => void;
}

export function UpgradeBanner({ onOpenUpgradeModal }: UpgradeBannerProps) {
  const [isPro, setIsPro] = useState<boolean>(() => isProUser());
  const [daysRemaining, setDaysRemaining] = useState<number>(() => getTrialDaysRemaining());
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleStatusChange = () => {
      setIsPro(isProUser());
      setDaysRemaining(getTrialDaysRemaining());
    };

    window.addEventListener('subscription_status_changed', handleStatusChange);
    return () => {
      window.removeEventListener('subscription_status_changed', handleStatusChange);
    };
  }, []);

  if (dismissed || isPro) return null;

  return (
    <div className="bg-gradient-to-r from-neutral-900 via-neutral-800 to-amber-950 text-white p-2.5 rounded-xl border border-neutral-800 flex items-center justify-between gap-2 mb-3 shadow-2xs">
      <div className="flex items-center gap-2 min-w-0">
        <div className="p-1 bg-amber-400 text-neutral-950 rounded-lg shrink-0">
          <Zap className="w-3.5 h-3.5 fill-neutral-950" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
              Trial Active ({daysRemaining} Days Left)
            </span>
            <span className="text-[9px] text-neutral-300 font-mono hidden sm:inline">
              • Limits: 5 shifts, 5 patrol times, 3 photos/day, 2 docs • Total salary hidden
            </span>
          </div>
          <p className="text-[11px] font-bold text-white truncate">
            Upgrade for {PRO_PRICE_TEXT} for unlimited access & total salary calculation
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => {
            playClickSound();
            onOpenUpgradeModal('Upgrade to Pro (R49,99/mo) for unlimited shifts, patrol times, daily photos, documents & total salary visibility!');
          }}
          className="bg-amber-400 hover:bg-amber-300 text-neutral-950 text-[11px] font-extrabold px-2.5 py-1 rounded-lg transition-colors shadow-2xs flex items-center gap-1 shrink-0"
        >
          <span>Upgrade</span>
          <ArrowRight className="w-3 h-3" />
        </button>

        <button
          onClick={() => {
            playClickSound();
            setDismissed(true);
          }}
          className="p-1 text-neutral-400 hover:text-white rounded-lg"
          title="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
