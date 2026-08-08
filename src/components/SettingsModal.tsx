import React, { useState, useEffect } from 'react';
import { Settings, X, Volume2, VolumeX, Bell, Moon, Sun, Shield, Trash2, Check, RefreshCw, Globe, DollarSign } from 'lucide-react';
import { isSoundEnabled, setSoundEnabled, playClickSound, playSuccessSound } from '../lib/audio';
import { getAppSettings, saveAppSettings } from '../lib/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CURRENCIES = [
  { code: 'ZAR', symbol: 'R', label: 'South African Rand (ZAR - R)' },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD - $)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR - €)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP - £)' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD - A$)' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (CAD - C$)' },
];

const COUNTRIES = [
  'South Africa',
  'United States',
  'United Kingdom',
  'European Union',
  'Australia',
  'Canada'
];

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [notificationsOn, setNotificationsOn] = useState<boolean>(true);
  const [currency, setCurrency] = useState<string>('ZAR');
  const [country, setCountry] = useState<string>('South Africa');
  const [resetToast, setResetToast] = useState(false);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const settings = getAppSettings();
    setCurrency(settings.currency);
    setCountry(settings.country);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleSound = (enabled: boolean) => {
    setSoundOn(enabled);
    setSoundEnabled(enabled);
    if (enabled) {
      playSuccessSound();
    }
  };

  const handleCurrencyChange = (newCurrency: string) => {
    const found = CURRENCIES.find(c => c.code === newCurrency);
    const symbol = found ? found.symbol : '$';
    setCurrency(newCurrency);
    saveAppSettings({ currency: newCurrency, currencySymbol: symbol });
    playClickSound();
  };

  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    saveAppSettings({ country: newCountry });
    playClickSound();
  };

  const handleResetData = () => {
    if (confirm('Reset shift logs and patrol schedules to default settings?')) {
      localStorage.removeItem('patrol_shift_records');
      localStorage.removeItem('patrol_time_schedules');
      playClickSound();
      setResetToast(true);
      setTimeout(() => {
        setResetToast(false);
        window.location.reload();
      }, 1200);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden relative max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-900 text-white">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold">App Settings & Currency</h3>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {resetToast && (
          <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Resetting local storage data...</span>
          </div>
        )}

        <div className="p-5 space-y-4 text-xs">
          {/* Currency & Country Settings */}
          <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 space-y-3">
            <div className="flex items-center gap-2 text-neutral-900 font-bold">
              <Globe className="w-4 h-4 text-amber-600" />
              <span>Currency & Intelligence Region</span>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-neutral-700">App Currency</label>
              <select
                value={currency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-neutral-700">Intelligence Country Region</label>
              <select
                value={country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {COUNTRIES.map(ct => (
                  <option key={ct} value={ct}>
                    {ct} Security Industry & Rates
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-neutral-500">Updates news, compliance standards, and rate intelligence for {country}.</p>
            </div>
          </div>

          {/* Sound Effect Toggle */}
          <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${soundOn ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-500'}`}>
                  {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </div>
                <div>
                  <h4 className="font-bold text-neutral-900">Click Sound Effects</h4>
                  <p className="text-[10px] text-neutral-500">Play audio click sound when tapping buttons</p>
                </div>
              </div>

              {/* Custom Toggle Switch */}
              <button
                onClick={() => handleToggleSound(!soundOn)}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  soundOn ? 'bg-emerald-600' : 'bg-neutral-300'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                    soundOn ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {soundOn && (
              <button
                onClick={() => playClickSound()}
                className="w-full py-1.5 bg-white hover:bg-neutral-100 border border-neutral-200 rounded-xl text-[11px] font-semibold text-neutral-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Test Click Sound</span>
              </button>
            )}
          </div>

          {/* Alarm Notifications Toggle */}
          <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-neutral-900">Patrol Alarm Audio Alerts</h4>
                <p className="text-[10px] text-neutral-500">Loud audible chime when timers trigger</p>
              </div>
            </div>

            <button
              onClick={() => {
                playClickSound();
                setNotificationsOn(!notificationsOn);
              }}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                notificationsOn ? 'bg-emerald-600' : 'bg-neutral-300'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                  notificationsOn ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Reset App Data Button */}
          <button
            onClick={handleResetData}
            className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-2xl font-bold text-xs transition-colors flex items-center justify-center gap-2 mt-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Saved App Data</span>
          </button>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="px-5 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-neutral-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

