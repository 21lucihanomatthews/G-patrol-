import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical, User, FileUp, ArrowUpCircle, Settings, Info, LogOut, X, Shield, UserCog, Zap, Check, Bell, BellRing, CheckCheck, Trash2, Clock, CheckCircle2, AlertCircle, BarChart3 } from 'lucide-react';
import { UserProfileModal } from './UserProfileModal';
import { UploadDocumentsModal } from './UploadDocumentsModal';
import { AboutModal } from './AboutModal';
import { AdminModal } from './AdminModal';
import { SettingsModal } from './SettingsModal';
import { SecurityIntelligenceModal } from './SecurityIntelligenceModal';
import { playClickSound, playBellChimeSound } from '../lib/audio';
import { isProUser } from '../lib/subscription';
import { getNotifications, markAllNotificationsAsRead, clearNotifications, AppNotification } from '../lib/notifications';
import { getAppSettings } from '../lib/settings';
import { subscribeToNotifications } from '../lib/firebaseClient';

interface HeaderProps {
  onOpenUpgradeModal?: (reason?: string) => void;
  onLogout?: () => void;
}

export function Header({ onOpenUpgradeModal, onLogout }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isPro, setIsPro] = useState<boolean>(() => isProUser());
  const [notifications, setNotifications] = useState<AppNotification[]>(() => getNotifications());
  const [appName, setAppName] = useState<string>(() => getAppSettings().appName || 'Patrol & Shift Operations');

  const currentUser = localStorage.getItem('gpatrol_logged_in_user');

  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let unsubscribe = () => {};
    if (currentUser) {
      unsubscribe = subscribeToNotifications(currentUser, (remoteNotifs) => {
        if (remoteNotifs && remoteNotifs.length > 0) {
          setNotifications(prev => {
            const combined = [...prev];
            let changed = false;
            remoteNotifs.forEach(rn => {
              if (!combined.some(p => p.id === rn.id)) {
                combined.push(rn as AppNotification);
                changed = true;
                // Optional: trigger bell chime if unread
              } else {
                 // Update status of existing ones
                 const existingIndex = combined.findIndex(p => p.id === rn.id);
                 if (existingIndex >= 0 && combined[existingIndex].read !== rn.read) {
                   combined[existingIndex] = rn as AppNotification;
                   changed = true;
                 }
              }
            });
            if (changed) {
              combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
              localStorage.setItem('patrol_notifications', JSON.stringify(combined));
              return combined;
            }
            return prev;
          });
        }
      });
    }
    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleStatusChange = () => {
      setIsPro(isProUser());
    };
    window.addEventListener('subscription_status_changed', handleStatusChange);
    return () => {
      window.removeEventListener('subscription_status_changed', handleStatusChange);
    };
  }, []);

  useEffect(() => {
    const handleNotifUpdate = () => {
      setNotifications(getNotifications());
    };
    window.addEventListener('notifications_updated', handleNotifUpdate);
    return () => {
      window.removeEventListener('notifications_updated', handleNotifUpdate);
    };
  }, []);

  useEffect(() => {
    const handleSettingsChange = () => {
      setAppName(getAppSettings().appName || 'Patrol & Shift Operations');
    };
    window.addEventListener('app_settings_changed', handleSettingsChange);
    return () => {
      window.removeEventListener('app_settings_changed', handleSettingsChange);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleToggleNotif = () => {
    if (!notifOpen) {
      playBellChimeSound();
    } else {
      playClickSound();
    }
    setMenuOpen(false);
    setNotifOpen(!notifOpen);
  };

  const handleMarkRead = () => {
    playClickSound();
    markAllNotificationsAsRead();
  };

  const handleClearNotifs = () => {
    playClickSound();
    clearNotifications();
  };

  const menuItems = [
    { id: 'intelligence', label: 'Rate & Salary Intelligence', icon: BarChart3 },
    { id: 'profile', label: 'User Profile', icon: User },
    ...(currentUser?.toLowerCase() === 'lucihanoelem@gmail.com' ? [{ id: 'admin', label: 'Admin Console', icon: UserCog }] : []),
    { id: 'upload', label: 'Upload documents', icon: FileUp },
    { id: 'upgrade', label: 'Upgrade Plan (R49,99)', icon: Zap },
    { id: 'settings', label: 'Settings & Sound', icon: Settings },
    { id: 'about', label: 'About App', icon: Info },
    { id: 'logout', label: 'Logout', icon: LogOut },
  ];

  const handleSelectMenu = (id: string) => {
    playClickSound();
    setMenuOpen(false);
    if (id === 'upgrade' && onOpenUpgradeModal) {
      onOpenUpgradeModal('Upgrade to Pro Access for R49,99/monthly');
    } else {
      setActiveModal(id);
    }
  };

  return (
    <>
      <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-neutral-200 py-2.5 px-4 z-40 flex items-center justify-between">
        {/* Subtle brand indicator */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-neutral-800 tracking-wide flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-neutral-900 fill-neutral-900" />
            <span>{appName}</span>
          </span>
        </div>

        {/* Top Right Corner Actions & Green Active Mark */}
        <div className="flex items-center gap-2">
          {isPro && (
            <button
              onClick={() => {
                playClickSound();
                if (onOpenUpgradeModal) onOpenUpgradeModal('PRO Plan Activated (R49,99/monthly)');
              }}
              className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300 transition-all shadow-2xs group cursor-pointer"
              title="Full Access Plan Active"
            >
              <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 transition-transform">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </div>
              <span className="text-[10px] font-extrabold tracking-wide uppercase">Plan Active</span>
            </button>
          )}

          {/* NOTIFICATION BELL FEATURE */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={handleToggleNotif}
              className="p-1.5 text-neutral-600 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors relative"
              title="Notifications"
            >
              {unreadCount > 0 ? (
                <BellRing className="w-5 h-5 text-amber-600 animate-bounce" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Popover */}
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-neutral-200 py-3 z-50 animate-fade-in text-neutral-900">
                <div className="px-4 pb-2 border-b border-neutral-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-neutral-800" />
                    <span className="font-extrabold text-xs uppercase tracking-wider text-neutral-900">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-200">
                        {unreadCount} new
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkRead}
                        className="text-[10px] font-bold text-neutral-600 hover:text-neutral-900 flex items-center gap-1 bg-neutral-100 hover:bg-neutral-200 px-2 py-1 rounded-lg transition-colors"
                        title="Mark all read"
                      >
                        <CheckCheck className="w-3 h-3 text-emerald-600" />
                        <span>Read all</span>
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        onClick={handleClearNotifs}
                        className="text-[10px] font-bold text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded-lg transition-colors"
                        title="Clear all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-neutral-400 text-xs space-y-1">
                      <Bell className="w-8 h-8 text-neutral-300 mx-auto stroke-1" />
                      <p className="font-medium text-neutral-500">No notifications yet</p>
                      <p className="text-[10px] text-neutral-400">Updates regarding proof of payment reviews will appear here.</p>
                    </div>
                  ) : (
                    notifications.map((item) => {
                      let IconComponent = Info;
                      let iconColor = 'text-blue-600 bg-blue-50 border-blue-200';

                      if (item.type === 'review') {
                        IconComponent = Clock;
                        iconColor = 'text-amber-600 bg-amber-50 border-amber-200';
                      } else if (item.type === 'success') {
                        IconComponent = CheckCircle2;
                        iconColor = 'text-emerald-600 bg-emerald-50 border-emerald-200';
                      } else if (item.type === 'rejection') {
                        IconComponent = AlertCircle;
                        iconColor = 'text-red-600 bg-red-50 border-red-200';
                      }

                      return (
                        <div
                          key={item.id}
                          className={`p-3.5 flex gap-3 text-xs transition-colors ${
                            !item.read ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-neutral-50'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${iconColor}`}>
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <div className="flex-1 space-y-0.5">
                            <div className="flex items-center justify-between">
                              <h5 className={`font-bold ${!item.read ? 'text-neutral-900' : 'text-neutral-700'}`}>
                                {item.title}
                              </h5>
                              {!item.read && (
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-600 leading-snug">{item.message}</p>
                            <span className="text-[9px] text-neutral-400 font-mono block pt-1">
                              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(item.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3-dot menu corner */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => {
                playClickSound();
                setMenuOpen(!menuOpen);
              }}
              className="p-1.5 text-neutral-600 hover:text-neutral-900 rounded-xl hover:bg-neutral-100 transition-colors relative"
              title="Menu"
            >
              <MoreVertical className="w-5 h-5" />
              {isPro && (
                <span className="absolute top-0.5 right-0.5 w-3 h-3 bg-emerald-500 text-white rounded-full flex items-center justify-center border-2 border-white shadow-2xs">
                  <Check className="w-2 h-2 stroke-[3]" />
                </span>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-neutral-200 py-2 z-50 animate-fade-in">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isUpgradeItem = item.id === 'upgrade';
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectMenu(item.id)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium transition-colors text-left ${
                        isUpgradeItem ? (isPro ? 'text-emerald-800 bg-emerald-50/80 font-bold hover:bg-emerald-100' : 'text-amber-700 bg-amber-50/80 font-bold hover:bg-amber-100') : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isUpgradeItem ? (isPro ? 'text-emerald-600' : 'text-amber-600 fill-amber-500') : 'text-neutral-500'}`} />
                        <span>{isUpgradeItem && isPro ? 'Plan Active (Pro)' : item.label}</span>
                      </div>
                      {isUpgradeItem && isPro && (
                        <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Dedicated Feature Modals */}
      <UserProfileModal
        isOpen={activeModal === 'profile'}
        onClose={() => setActiveModal(null)}
      />

      <AdminModal
        isOpen={activeModal === 'admin'}
        onClose={() => setActiveModal(null)}
      />

      <UploadDocumentsModal
        isOpen={activeModal === 'upload'}
        onClose={() => setActiveModal(null)}
        onOpenUpgradeModal={onOpenUpgradeModal}
      />

      <SettingsModal
        isOpen={activeModal === 'settings'}
        onClose={() => setActiveModal(null)}
      />

      <AboutModal
        isOpen={activeModal === 'about'}
        onClose={() => setActiveModal(null)}
      />

      <SecurityIntelligenceModal
        isOpen={activeModal === 'intelligence'}
        onClose={() => setActiveModal(null)}
        onOpenUpgradeModal={onOpenUpgradeModal}
      />

      {/* Modal for Logout */}
      {activeModal === 'logout' && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4 border border-neutral-100 relative">
            <button
              onClick={() => {
                playClickSound();
                setActiveModal(null);
              }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700 p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-3 text-center">
              <h3 className="text-base font-bold text-neutral-900">Confirm Logout</h3>
              <p className="text-xs text-neutral-500">Are you sure you want to end your current session and log out?</p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    playClickSound();
                    setActiveModal(null);
                  }}
                  className="flex-1 py-2.5 border border-neutral-200 text-neutral-700 font-medium rounded-xl text-sm hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    playClickSound();
                    localStorage.removeItem('gpatrol_logged_in_user');
                    setActiveModal(null);
                    if (onLogout) onLogout();
                  }}
                  className="flex-1 py-2.5 bg-red-600 text-white font-medium rounded-xl text-sm hover:bg-red-700 shadow-xs"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

