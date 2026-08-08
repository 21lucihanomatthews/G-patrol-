import { playBellChimeSound } from './audio';
import { syncNotificationToFirestore } from './firebaseClient';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'review' | 'success' | 'rejection' | 'info';
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-welcome',
    title: 'Welcome to Patrol Operations',
    message: 'Upgrade to Pro Access for R49,99/monthly via Capitec bank transfer to unlock unlimited shifts, alarms, and vault storage.',
    timestamp: new Date().toISOString(),
    read: false,
    type: 'info',
  },
];

export function getNotifications(): AppNotification[] {
  try {
    const saved = localStorage.getItem('patrol_notifications');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to parse notifications', e);
  }
  return DEFAULT_NOTIFICATIONS;
}

export function addNotification(
  notification: Omit<AppNotification, 'id' | 'timestamp' | 'read'>,
  userEmail?: string
): AppNotification {
  const list = getNotifications();
  const newNotif: AppNotification = {
    ...notification,
    id: 'notif-' + Date.now(),
    timestamp: new Date().toISOString(),
    read: false,
  };
  const updated = [newNotif, ...list];
  try {
    localStorage.setItem('patrol_notifications', JSON.stringify(updated));
    window.dispatchEvent(new Event('notifications_updated'));
    playBellChimeSound();
    
    if (userEmail) {
      syncNotificationToFirestore(newNotif, userEmail);
    }
  } catch (e) {
    console.error('Failed to save notification', e);
  }
  return newNotif;
}

export function markAllNotificationsAsRead(): void {
  const list = getNotifications();
  const updated = list.map((n) => ({ ...n, read: true }));
  try {
    localStorage.setItem('patrol_notifications', JSON.stringify(updated));
    window.dispatchEvent(new Event('notifications_updated'));
  } catch (e) {
    console.error('Failed to mark notifications read', e);
  }
}

export function clearNotifications(): void {
  try {
    localStorage.setItem('patrol_notifications', JSON.stringify([]));
    window.dispatchEvent(new Event('notifications_updated'));
  } catch (e) {
    console.error('Failed to clear notifications', e);
  }
}
