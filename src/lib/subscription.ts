import { setSubscriptionApi, resetTrialApi } from './api';

// Subscription & Trial Tier Limit Manager
export const PRO_PRICE_TEXT = 'R49,99/monthly';

export const FREE_LIMITS = {
  maxShifts: 5,
  maxPatrols: 5,
  maxPicturesPerDay: 3,
  maxDocuments: 2,
  trialDays: 10,
};

const TRIAL_DURATION_MS = FREE_LIMITS.trialDays * 24 * 60 * 60 * 1000;

export function isProUser(): boolean {
  try {
    const saved = localStorage.getItem('patrol_is_pro_active');
    return saved === 'true';
  } catch (e) {
    return false;
  }
}

export function setProUserStatus(active: boolean): void {
  try {
    localStorage.setItem('patrol_is_pro_active', active ? 'true' : 'false');
    setSubscriptionApi(active);
    window.dispatchEvent(new Event('subscription_status_changed'));
  } catch (e) {
    console.error('Failed to save subscription status', e);
  }
}

export function canAddShift(currentCount: number): boolean {
  if (isProUser()) return true;
  return currentCount < FREE_LIMITS.maxShifts;
}

export function canAddPatrol(currentCount: number): boolean {
  if (isProUser()) return true;
  return currentCount < FREE_LIMITS.maxPatrols;
}

export function canUploadDocument(currentCount: number): boolean {
  if (isProUser()) return true;
  return currentCount < FREE_LIMITS.maxDocuments;
}

// Daily Photo Limit Tracking for Trial Users (3 per day)
export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getTodayPhotoCount(): number {
  try {
    const saved = localStorage.getItem('patrol_daily_photo_data');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.date === getTodayDateString()) {
        return parsed.count || 0;
      }
    }
  } catch (e) {
    console.error('Failed to parse daily photo count', e);
  }
  return 0;
}

export function incrementTodayPhotoCount(): void {
  try {
    const current = getTodayPhotoCount();
    const newData = {
      date: getTodayDateString(),
      count: current + 1,
    };
    localStorage.setItem('patrol_daily_photo_data', JSON.stringify(newData));
    window.dispatchEvent(new Event('daily_photos_updated'));
  } catch (e) {
    console.error('Failed to increment daily photo count', e);
  }
}

export function canCaptureTodayPhoto(): boolean {
  if (isProUser()) return true;
  return getTodayPhotoCount() < FREE_LIMITS.maxPicturesPerDay;
}

export function canSaveGalleryPhoto(currentCount: number): boolean {
  if (isProUser()) return true;
  return getTodayPhotoCount() < FREE_LIMITS.maxPicturesPerDay;
}

// 10-Day Trial Countdown & Reset Logic
export function getTrialStartTime(): number {
  try {
    const saved = localStorage.getItem('patrol_trial_start_time');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to read trial start time', e);
  }
  const now = Date.now();
  try {
    localStorage.setItem('patrol_trial_start_time', now.toString());
  } catch (e) {
    console.error('Failed to initialize trial start time', e);
  }
  return now;
}

export function getTrialDaysRemaining(): number {
  if (isProUser()) return FREE_LIMITS.trialDays;
  const startTime = getTrialStartTime();
  const elapsedMs = Date.now() - startTime;
  const remainingMs = TRIAL_DURATION_MS - elapsedMs;
  if (remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}

export function isTrialExpired(): boolean {
  if (isProUser()) return false;
  const startTime = getTrialStartTime();
  return Date.now() - startTime >= TRIAL_DURATION_MS;
}

export function resetAppTrialData(): void {
  try {
    localStorage.removeItem('patrol_shift_records');
    localStorage.removeItem('patrol_time_schedules');
    localStorage.removeItem('patrol_gallery_images');
    localStorage.removeItem('patrol_stored_documents');
    localStorage.removeItem('patrol_daily_photo_data');
    localStorage.removeItem('patrol_proof_documents');
    localStorage.setItem('patrol_trial_start_time', Date.now().toString());
    resetTrialApi();
    window.dispatchEvent(new Event('subscription_status_changed'));
    window.dispatchEvent(new Event('trial_reset_occurred'));
  } catch (e) {
    console.error('Failed to reset app trial data', e);
  }
}
