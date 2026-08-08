// Client-side API client for Express backend integration
import { Shift, PatrolTime } from '../types';

export async function fetchShiftsApi(): Promise<Shift[] | null> {
  try {
    const res = await fetch('/api/shifts');
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Backend API request failed, fallback to local storage', e);
  }
  return null;
}

export async function createShiftApi(shift: Shift): Promise<Shift | null> {
  try {
    const res = await fetch('/api/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(shift),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Failed to save shift via backend API', e);
  }
  return null;
}

export async function updateShiftApi(id: string, updates: Partial<Shift>): Promise<Shift | null> {
  try {
    const res = await fetch(`/api/shifts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Failed to update shift via backend API', e);
  }
  return null;
}

export async function deleteShiftApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
    if (res.ok) return true;
  } catch (e) {
    console.warn('Failed to delete shift via backend API', e);
  }
  return false;
}

export async function fetchPatrolsApi(): Promise<PatrolTime[] | null> {
  try {
    const res = await fetch('/api/patrols');
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('Failed to fetch patrols from backend API', e);
  }
  return null;
}

export async function createPatrolApi(patrol: PatrolTime): Promise<PatrolTime | null> {
  try {
    const res = await fetch('/api/patrols', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patrol),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to create patrol via backend API', e);
  }
  return null;
}

export async function updatePatrolApi(id: string, updates: Partial<PatrolTime>): Promise<PatrolTime | null> {
  try {
    const res = await fetch(`/api/patrols/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to update patrol via backend API', e);
  }
  return null;
}

export async function deletePatrolApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/patrols/${id}`, { method: 'DELETE' });
    if (res.ok) return true;
  } catch (e) {
    console.warn('Failed to delete patrol via backend API', e);
  }
  return false;
}

export async function fetchDocumentsApi(): Promise<any[] | null> {
  try {
    const res = await fetch('/api/documents');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch documents via backend API', e);
  }
  return null;
}

export async function uploadDocumentApi(doc: any): Promise<any | null> {
  try {
    const res = await fetch('/api/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to upload document via backend API', e);
  }
  return null;
}

export async function deleteDocumentApi(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    if (res.ok) return true;
  } catch (e) {
    console.warn('Failed to delete document via backend API', e);
  }
  return false;
}

export async function fetchPhotosApi(): Promise<any[] | null> {
  try {
    const res = await fetch('/api/photos');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch photos via backend API', e);
  }
  return null;
}

export async function savePhotoApi(photo: any): Promise<any | null> {
  try {
    const res = await fetch('/api/photos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(photo),
    });
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to save photo via backend API', e);
  }
  return null;
}

export async function fetchSubscriptionApi(): Promise<{ isProActive: boolean; trialStartTime: number; todayPhotoCount: number } | null> {
  try {
    const res = await fetch('/api/subscription');
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('Failed to fetch subscription status from backend API', e);
  }
  return null;
}

export async function setSubscriptionApi(isProActive: boolean): Promise<boolean> {
  try {
    const res = await fetch('/api/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isProActive }),
    });
    if (res.ok) return true;
  } catch (e) {
    console.warn('Failed to set subscription via backend API', e);
  }
  return false;
}

export async function resetTrialApi(): Promise<boolean> {
  try {
    const res = await fetch('/api/subscription/reset-trial', { method: 'POST' });
    if (res.ok) return true;
  } catch (e) {
    console.warn('Failed to reset trial via backend API', e);
  }
  return false;
}
