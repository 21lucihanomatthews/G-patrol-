import React, { useState, useEffect } from 'react';
import { TabType, SavedImage } from './types';
import { Header } from './components/Header';
import { BottomNavBar } from './components/BottomNavBar';
import { ShiftsView } from './components/ShiftsView';
import { PatrolTimeView } from './components/PatrolTimeView';
import { CaptureView } from './components/CaptureView';
import { GalleryView } from './components/GalleryView';
import { UpgradeBanner } from './components/UpgradeBanner';
import { UpgradeModal } from './components/UpgradeModal';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen } from './components/AuthScreen';
import { SubscriptionModal } from './components/SubscriptionModal';
import { OnboardingTour } from './components/OnboardingTour';
import { isTrialExpired, resetAppTrialData, isProUser } from './lib/subscription';
import { getAppSettings, AppSettings } from './lib/settings';
import { fetchPhotosApi } from './lib/api';
import { Clock, RefreshCw, Zap, AlertTriangle } from 'lucide-react';
import { playClickSound, playSuccessSound } from './lib/audio';

const INITIAL_GALLERY: SavedImage[] = [
  {
    id: 'sample-1',
    url: 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1200&q=80',
    timestamp: 'Today, 08:15 AM',
    title: 'Main Gate Audit',
  },
  {
    id: 'sample-2',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f86f8?auto=format&fit=crop&w=1200&q=80',
    timestamp: 'Today, 10:45 AM',
    title: 'Perimeter Check',
  },
];

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return !!localStorage.getItem('gpatrol_logged_in_user');
  });
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showOnboardingTour, setShowOnboardingTour] = useState(false);

  const [activeTab, setActiveTab] = useState<TabType>('shifts');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [showTrialExpiredModal, setShowTrialExpiredModal] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(() => getAppSettings());

  // Persistent Gallery Images State
  const [savedGalleryImages, setSavedGalleryImages] = useState<SavedImage[]>(() => {
    try {
      const stored = localStorage.getItem('patrol_gallery_images');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load gallery images from storage', e);
    }
    return INITIAL_GALLERY;
  });

  useEffect(() => {
    fetchPhotosApi().then((data) => {
      if (data && Array.isArray(data)) {
        setSavedGalleryImages(data);
      }
    });
  }, []);

  useEffect(() => {
    const handleSettingsChange = () => {
      setAppSettings(getAppSettings());
    };
    window.addEventListener('app_settings_changed', handleSettingsChange);
    return () => {
      window.removeEventListener('app_settings_changed', handleSettingsChange);
    };
  }, []);

  // Check trial expiration on mount & tab navigation
  useEffect(() => {
    if (isLoggedIn && !isProUser() && isTrialExpired()) {
      setShowTrialExpiredModal(true);
    }
  }, [activeTab, isLoggedIn]);

  useEffect(() => {
    const handleTrialReset = () => {
      setSavedGalleryImages(INITIAL_GALLERY);
      setShowTrialExpiredModal(false);
    };
    window.addEventListener('trial_reset_occurred', handleTrialReset);
    return () => {
      window.removeEventListener('trial_reset_occurred', handleTrialReset);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('patrol_gallery_images', JSON.stringify(savedGalleryImages));
    } catch (e) {
      console.error('Failed to save gallery images', e);
    }
  }, [savedGalleryImages]);

  const handleOpenUpgradeModal = (reason?: string) => {
    setUpgradeReason(reason || null);
    setIsUpgradeModalOpen(true);
  };

  const handleSaveToGallery = (image: SavedImage) => {
    setSavedGalleryImages((prev) => [image, ...prev]);
  };

  const handleDeleteImage = (id: string) => {
    setSavedGalleryImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleStartNewTrial = () => {
    playSuccessSound();
    resetAppTrialData();
    setShowTrialExpiredModal(false);
  };

  // Splash Screen view
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  // Auth Screen if not logged in
  if (!isLoggedIn) {
    return (
      <AuthScreen
        onLoginSuccess={() => {
          setIsLoggedIn(true);
        }}
        onRegisterSuccess={() => {
          setIsLoggedIn(true);
          // After successful registration: show subscription pop-up feature
          setShowSubscriptionModal(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white/95 text-neutral-900 flex flex-col font-sans selection:bg-neutral-900 selection:text-white relative overflow-x-hidden">
      {/* Background Wallpaper with Blur Effect */}
      {appSettings.wallpaperUrl && (
        <div
          className="fixed inset-0 pointer-events-none z-0 transition-all duration-300"
          style={{
            backgroundImage: `url(${appSettings.wallpaperUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: `blur(${appSettings.blurLevel || 0}px)`,
            transform: 'scale(1.05)',
          }}
        />
      )}
      {appSettings.wallpaperUrl && (
        <div className="fixed inset-0 pointer-events-none z-0 bg-white/50 backdrop-blur-[1px]" />
      )}

      <div className="relative z-10 flex flex-col min-h-screen">
        {activeTab !== 'capture' && (
          <Header 
            onOpenUpgradeModal={handleOpenUpgradeModal} 
            onLogout={() => {
              setIsLoggedIn(false);
              setActiveTab('shifts'); // Reset to default tab for next login
            }}
          />
        )}

        <main className={`flex-1 ${activeTab === 'capture' ? 'w-full h-full p-0 m-0' : 'max-w-xl w-full mx-auto px-4 py-4'}`}>
          {activeTab !== 'capture' && (
            <UpgradeBanner onOpenUpgradeModal={handleOpenUpgradeModal} />
          )}

          {activeTab === 'shifts' && (
            <ShiftsView onOpenUpgradeModal={handleOpenUpgradeModal} />
          )}
          {activeTab === 'patrol' && (
            <PatrolTimeView onOpenUpgradeModal={handleOpenUpgradeModal} />
          )}
          {activeTab === 'capture' && (
            <CaptureView
              onSaveToGallery={handleSaveToGallery}
              onNavigate={setActiveTab}
              savedCount={savedGalleryImages.length}
              onOpenUpgradeModal={handleOpenUpgradeModal}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryView images={savedGalleryImages} onDeleteImage={handleDeleteImage} />
          )}
        </main>

        {activeTab !== 'capture' && <BottomNavBar activeTab={activeTab} setActiveTab={setActiveTab} />}
      </div>

      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        reasonText={upgradeReason}
      />

      {/* Subscription Pop-up feature after Registration */}
      <SubscriptionModal
        isOpen={showSubscriptionModal}
        onClose={() => {
          setShowSubscriptionModal(false);
          // After subscription modal, check if onboarding tour was completed
          if (!localStorage.getItem('gpatrol_onboarding_completed')) {
            setShowOnboardingTour(true);
          }
        }}
      />

      {/* Guided Onboarding Tour (explaining all features once to new users) */}
      <OnboardingTour
        isOpen={showOnboardingTour}
        onComplete={() => {
          setShowOnboardingTour(false);
        }}
      />

      {/* 10-Day Trial Expired Reset Modal */}
      {showTrialExpiredModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-neutral-200 text-center space-y-4">
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto border border-red-200 shadow-xs">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-neutral-900">10-Day Trial Expired!</h3>
              <p className="text-xs text-neutral-600 leading-snug">
                Your 10-day trial period has ended. In trial mode, the application automatically resets after 10 days.
              </p>
            </div>

            <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-200 text-left text-[11px] space-y-1 text-neutral-700">
              <div className="font-bold text-neutral-900">Trial Limits Reminder:</div>
              <div>• Max 5 Shifts</div>
              <div>• Max 5 Patrol Times</div>
              <div>• Max 3 Pictures per day</div>
              <div>• Max 2 Uploaded Documents</div>
              <div>• Total Shift Salary Hidden</div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => {
                  playClickSound();
                  setShowTrialExpiredModal(false);
                  handleOpenUpgradeModal('Trial expired (10 days completed). Upgrade to Pro for R49,99/monthly for unlimited access!');
                }}
                className="w-full py-3 bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Upgrade to Pro Access (R49,99/mo)</span>
              </button>

              <button
                onClick={handleStartNewTrial}
                className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
                <span>Reset & Start New 10-Day Trial</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
