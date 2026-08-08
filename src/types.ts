export type TabType = 'shifts' | 'patrol' | 'capture' | 'gallery';

export interface Shift {
  id: string;
  day: string;
  siteName: string;
  rate: number; // in Rands (R) or any currency rate amount
  hours: number;
  salary: number; // rate * hours
  status: 'Upcoming' | 'In Progress' | 'Completed';
}

export interface ClockPoint {
  id: string;
  name: string;
  completed: boolean;
  failed?: boolean;
  completedAt?: string;
}

export interface PatrolTime {
  id: string;
  time: string; // e.g. "08:00 AM" or "14:30"
  title: string;
  location: string;
  alarmEnabled: boolean;
  alarmTime?: string; // e.g. "08:00"
  completed: boolean;
  failed?: boolean; // if patrol failed / missed
  notes?: string;
  clockPoints?: ClockPoint[];
}

export interface SavedImage {
  id: string;
  url: string;
  timestamp: string;
  title?: string;
}

export interface UserProfile {
  fullName: string;
  badgeNumber: string;
  email: string;
  phone: string;
  sector: string;
  role: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  profilePictureUrl: string;
  bio: string;
}

export interface StoredDocument {
  id: string;
  name: string;
  size: number; // in bytes
  type: string; // mime type or extension
  uploadDate: string;
  dataUrl?: string; // stored base64 or blob URL
}
