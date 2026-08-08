import React, { useState, useRef, useEffect } from 'react';
import { SavedImage, TabType } from '../types';
import { Camera, RefreshCw, CheckCircle, Trash2, Check, X, Image as ImageIcon, ArrowLeft, Zap } from 'lucide-react';
import { playClickSound, playSuccessSound } from '../lib/audio';
import { canSaveGalleryPhoto, FREE_LIMITS, isProUser, canCaptureTodayPhoto, getTodayPhotoCount, incrementTodayPhotoCount } from '../lib/subscription';
import { savePhotoApi } from '../lib/api';
import { ShareBar } from './ShareBar';

interface CaptureViewProps {
  onSaveToGallery: (image: SavedImage) => void;
  onNavigate: (tab: TabType) => void;
  onOpenUpgradeModal?: (reason?: string) => void;
  savedCount?: number;
  currentGalleryCount?: number;
}

export function CaptureView({
  onSaveToGallery,
  onNavigate,
  onOpenUpgradeModal,
  savedCount,
  currentGalleryCount = 0,
}: CaptureViewProps) {
  const countToUse = savedCount !== undefined ? savedCount : currentGalleryCount;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Full Screen Captured Photo State
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  // Fallback sample images if hardware camera is restricted
  const fallbackSamples = [
    { name: 'Gate Inspection', url: 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1200&q=80' },
    { name: 'Perimeter Check', url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f86f8?auto=format&fit=crop&w=1200&q=80' },
    { name: 'Control Room', url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80' },
  ];

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setStreamActive(true);
      }
    } catch (err) {
      console.warn('Live camera access unavailable, using simulated full screen snapshot generator', err);
      setCameraError('Live feed unavailable. Shutter will generate snapshot.');
      setStreamActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setStreamActive(false);
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  // Duty Status / Visit Tag selection
  const [selectedBadge, setSelectedBadge] = useState<'On Duty' | 'OFF Duty' | '1st Visit' | '2nd Visit' | 'None'>('On Duty');

  // Helper to burn mandatory timestamp and selected duty/visit badge onto photo canvas
  const drawOverlaysOnCanvas = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    badge: string
  ) => {
    const timestampStr = new Date().toLocaleString('en-ZA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    // 1. Sleek Compact Bottom Timestamp Banner
    const bannerHeight = Math.max(32, Math.floor(height * 0.048));
    const bannerY = height - bannerHeight;

    // Dark semi-transparent background along bottom edge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(0, bannerY, width, bannerHeight);

    // Amber accent top line on banner
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, bannerY, width, Math.max(2, Math.floor(height * 0.003)));

    // Compact Timestamp text
    const fontSize = Math.max(11, Math.floor(height * 0.022));
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${fontSize}px sans-serif, monospace`;
    ctx.textBaseline = 'middle';

    const textY = bannerY + bannerHeight / 2 + 1;
    ctx.fillText(`🕒 ${timestampStr}`, 14, textY);

    // 2. Duty / Visit Badge (Sleek Compact Size)
    if (badge && badge !== 'None') {
      let bgStyle = '#10b981'; // Green for On Duty
      if (badge === 'OFF Duty') bgStyle = '#ef4444'; // Red for OFF Duty
      if (badge === '1st Visit') bgStyle = '#2563eb'; // Blue for 1st Visit
      if (badge === '2nd Visit') bgStyle = '#9333ea'; // Purple for 2nd Visit

      const badgeFontSize = Math.max(11, Math.floor(height * 0.024));
      ctx.font = `bold ${badgeFontSize}px sans-serif`;
      const textMetrics = ctx.measureText(badge.toUpperCase());
      const badgeWidth = textMetrics.width + 20;
      const badgeHeight = Math.max(24, Math.floor(height * 0.036));

      // Draw Top-Left Pill Badge on photo
      const badgeX = 14;
      const badgeY = 14;

      ctx.fillStyle = bgStyle;
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 6);
        ctx.fill();
      } else {
        ctx.fillRect(badgeX, badgeY, badgeWidth, badgeHeight);
      }

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillText(badge.toUpperCase(), badgeX + 10, badgeY + badgeHeight / 2 + 1);

      // Also render badge text on right side of bottom timestamp banner
      const rightBadgeText = `[ ${badge.toUpperCase()} ]`;
      ctx.font = `bold ${fontSize}px sans-serif`;
      const rightMetrics = ctx.measureText(rightBadgeText);
      ctx.fillStyle = bgStyle;
      ctx.fillText(rightBadgeText, width - rightMetrics.width - 14, textY);
    }
  };

  const handleTakeSnapshot = () => {
    playClickSound();

    if (!canCaptureTodayPhoto()) {
      if (onOpenUpgradeModal) {
        onOpenUpgradeModal(`Trial user daily limit reached (${FREE_LIMITS.maxPicturesPerDay} pictures per day max). Upgrade for R49,99/monthly for unlimited pictures!`);
      }
      return;
    }

    // Live canvas snapshot if video stream is active
    if (streamActive && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        drawOverlaysOnCanvas(ctx, canvas.width, canvas.height, selectedBadge);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedPhotoUrl(dataUrl);
        return;
      }
    }

    // Fallback simulated snapshot generator
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const randomSample = fallbackSamples[Math.floor(Math.random() * fallbackSamples.length)];
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawOverlaysOnCanvas(ctx, canvas.width, canvas.height, selectedBadge);
        setCapturedPhotoUrl(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = randomSample.url;
    }
  };

  const handleSavePhoto = () => {
    if (!capturedPhotoUrl) return;

    if (!canCaptureTodayPhoto()) {
      if (onOpenUpgradeModal) {
        onOpenUpgradeModal(`Trial daily limit reached (${FREE_LIMITS.maxPicturesPerDay} pictures per day max). Upgrade for R49,99/monthly for unlimited picture captures!`);
      }
      return;
    }

    playSuccessSound();
    incrementTodayPhotoCount();
    const newImage: SavedImage = {
      id: Date.now().toString(),
      url: capturedPhotoUrl,
      timestamp: new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
      title: `${selectedBadge !== 'None' ? selectedBadge + ' • ' : ''}Snap ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    };

    savePhotoApi(newImage);
    onSaveToGallery(newImage);
    setCapturedPhotoUrl(null);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleDeletePhoto = () => {
    playClickSound();
    setCapturedPhotoUrl(null);
  };

  return (
    <div className="fixed inset-0 bg-black z-50 overflow-hidden w-screen h-screen">
      {/* Off-screen canvas element for drawing image snapshots */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Save Success Toast Banner */}
      {saveToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 text-xs font-bold animate-bounce">
          <CheckCircle className="w-4 h-4" />
          <span>Saved to Gallery successfully!</span>
        </div>
      )}

      {/* FULL SCREEN REVIEW MODE (IF PHOTO WAS TAKEN) */}
      {capturedPhotoUrl ? (
        <div className="fixed inset-0 bg-black z-50 flex flex-col justify-between p-4 sm:p-6 animate-fade-in">
          {/* Header Bar with Back Arrow */}
          <div className="flex items-center justify-between text-white z-10 pt-2">
            <button
              onClick={() => {
                playClickSound();
                setCapturedPhotoUrl(null);
              }}
              className="bg-neutral-800/90 text-white px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border border-neutral-700 hover:bg-neutral-700 transition-colors shadow-md"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Camera</span>
            </button>

            <span className="text-xs font-mono uppercase bg-neutral-800/90 backdrop-blur-md px-3.5 py-1.5 rounded-full font-bold text-neutral-200 border border-neutral-700">
              Full Screen Preview
            </span>
          </div>

          {/* Full Screen Captured Photo Display */}
          <div className="flex-1 my-2 relative rounded-2xl overflow-hidden bg-neutral-950 flex items-center justify-center border border-neutral-800">
            <img
              src={capturedPhotoUrl}
              alt="Full Screen Captured Snap"
              className="max-h-full max-w-full object-contain"
            />
          </div>

          {/* Social Media Sharing Bar (WhatsApp, Facebook, X, Telegram, Share Sheet) */}
          <div className="max-w-md mx-auto w-full z-10 mb-2">
            <ShareBar
              imageUrl={capturedPhotoUrl}
              title={`Patrol Photo [${selectedBadge}]`}
              caption={`Patrol Operations Guard Photo Capture (${selectedBadge})`}
            />
          </div>

          {/* Bottom Action Controls: Retake / Delete or Save to Gallery */}
          <div className="flex items-center justify-center gap-3 max-w-md mx-auto w-full z-10 pb-2">
            <button
              onClick={handleDeletePhoto}
              className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 border border-neutral-700 transition-colors shadow-md"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
              <span>Delete / Retake</span>
            </button>

            <button
              onClick={handleSavePhoto}
              className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-lg"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Save to Gallery</span>
            </button>
          </div>
        </div>
      ) : (
        /* FULL SCREEN CAMERA VIEW - Fills entire screen with live stream */
        <div className="relative w-full h-full flex flex-col justify-between p-4 sm:p-6">
          {/* Edge-to-edge Video Background */}
          <video
            ref={videoRef}
            playsInline
            muted
            className={`absolute inset-0 w-full h-full object-cover z-0 ${streamActive ? 'block' : 'hidden'}`}
          />

          {!streamActive && (
            <div className="absolute inset-0 z-0 bg-neutral-950 flex items-center justify-center text-center text-neutral-400 p-6">
              <div className="space-y-3 max-w-xs">
                <Camera className="w-16 h-16 mx-auto text-neutral-600 animate-pulse" />
                <p className="text-sm font-semibold text-neutral-200">
                  {cameraError || 'Full screen camera feed active'}
                </p>
                <p className="text-xs text-neutral-500">
                  Tap shutter button below to capture picture
                </p>
              </div>
            </div>
          )}

          {/* Top Floating HUD Bar with Back Arrow */}
          <div className="relative z-10 flex items-center justify-between pt-2">
            <button
              onClick={() => {
                playClickSound();
                onNavigate('shifts');
              }}
              className="bg-black/60 hover:bg-black/80 backdrop-blur-md text-white px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 border border-white/20 shadow-lg transition-all active:scale-95"
              title="Go Back to Main App"
            >
              <ArrowLeft className="w-4 h-4 text-white" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              {isProUser() && (
                <span className="text-[10px] font-extrabold bg-emerald-500/90 text-white px-2.5 py-1.5 rounded-full flex items-center gap-1 shadow-md border border-emerald-400">
                  <Check className="w-3 h-3 stroke-[3]" />
                  <span>PRO ACTIVE</span>
                </span>
              )}

              <span className="text-[11px] font-mono bg-red-600/90 text-white px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 shadow-md">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                FULL SCREEN
              </span>

              <button
                onClick={() => {
                  playClickSound();
                  startCamera();
                }}
                className="p-2.5 bg-black/50 hover:bg-black/80 backdrop-blur-md text-white rounded-full transition-all border border-white/20 shadow-lg active:scale-95"
                title="Restart Camera Stream"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Duty Status & Visit Badge Selector floating bar */}
          <div className="relative z-10 mx-auto mb-3">
            <div className="bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20 shadow-2xl flex items-center gap-1.5 overflow-x-auto max-w-xs sm:max-w-md">
              {[
                { id: 'On Duty', label: 'On Duty', bg: 'bg-emerald-600 border-emerald-400' },
                { id: 'OFF Duty', label: 'OFF Duty', bg: 'bg-red-600 border-red-400' },
                { id: '1st Visit', label: '1st Visit', bg: 'bg-blue-600 border-blue-400' },
                { id: '2nd Visit', label: '2nd Visit', bg: 'bg-purple-600 border-purple-400' },
              ].map((badgeItem) => {
                const isActive = selectedBadge === badgeItem.id;
                return (
                  <button
                    key={badgeItem.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedBadge(badgeItem.id as any);
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide transition-all border whitespace-nowrap shrink-0 ${
                      isActive
                        ? `${badgeItem.bg} text-white shadow-md scale-105 ring-2 ring-white/50`
                        : 'bg-neutral-800/80 text-neutral-300 border-neutral-700 hover:bg-neutral-700 hover:text-white'
                    }`}
                  >
                    {badgeItem.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Floating Shutter Controls Bar */}
          <div className="relative z-10 flex items-center justify-between pb-4 px-2">
            {/* Upgrade Badge or Back quick button */}
            <button
              onClick={() => {
                playClickSound();
                onNavigate('shifts');
              }}
              className="p-3 bg-black/50 hover:bg-black/80 backdrop-blur-md text-white rounded-2xl border border-white/20 flex items-center gap-1 text-xs font-bold shadow-lg transition-all active:scale-95"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </button>

            {/* Shutter Button Center */}
            <button
              onClick={handleTakeSnapshot}
              className="w-20 h-20 rounded-full border-4 border-white bg-white/20 p-1.5 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-2xl backdrop-blur-xs"
              title="Capture Photo"
            >
              <div className="w-full h-full bg-white rounded-full shadow-inner flex items-center justify-center">
                <Camera className="w-8 h-8 text-neutral-950" />
              </div>
            </button>

            {/* Gallery Quick Link Right */}
            <button
              onClick={() => {
                playClickSound();
                onNavigate('gallery');
              }}
              className="p-3 bg-black/50 hover:bg-black/80 backdrop-blur-md text-white rounded-2xl border border-white/20 flex items-center gap-1.5 text-xs font-medium shadow-lg transition-all active:scale-95"
              title="Open Gallery"
            >
              <ImageIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Gallery</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


