export interface AppSettings {
  country: string;
  wallpaperUrl?: string;
  blurLevel?: number; // 0 to 20 px
  appName?: string;
}

const SETTINGS_KEY = 'app_user_settings';

export const DEFAULT_SETTINGS: AppSettings = {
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
  const symbol = 'R';
  return `${symbol} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

