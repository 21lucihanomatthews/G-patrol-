export interface AppSettings {
  currency: string;
  currencySymbol: string;
  country: string;
  wallpaperUrl?: string;
  blurLevel?: number; // 0 to 20 px
  appName?: string;
}

export const CURRENCY_OPTIONS = [
  { code: 'ZAR', symbol: 'R', name: 'South African Rand (R)' },
  { code: 'USD', symbol: '$', name: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', name: 'Euro (€)' },
  { code: 'GBP', symbol: '£', name: 'British Pound (£)' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar (A$)' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar (C$)' },
];

const SETTINGS_KEY = 'app_user_settings';

export const DEFAULT_SETTINGS: AppSettings = {
  currency: 'ZAR',
  currencySymbol: 'R',
  country: 'South Africa',
  wallpaperUrl: '',
  blurLevel: 0,
  appName: 'Patrol & Shift Operations'
};

export function getAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (e) {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveAppSettings(settings: Partial<AppSettings>) {
  const current = getAppSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('app_settings_changed'));
  return updated;
}

export function formatCurrency(amount: number): string {
  const settings = getAppSettings();
  const symbol = settings.currencySymbol || 'R';
  return `${symbol} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

