import React, { useState } from 'react';
import { Share2, Download, Check, ExternalLink, MessageCircle } from 'lucide-react';
import { playClickSound } from '../lib/audio';

interface ShareBarProps {
  imageUrl: string;
  title?: string;
  caption?: string;
}

export function ShareBar({ imageUrl, title = 'Patrol Snap Photo', caption = 'Patrol Operations Photo Capture' }: ShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  // Helper to convert data URL or image URL to a File
  const getFileFromUrl = async (url: string, filename = 'patrol_snap.jpg'): Promise<File> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new File([blob], filename, { type: 'image/jpeg' });
  };

  // 1. Native Mobile / Web Share Sheet
  const handleNativeShare = async () => {
    playClickSound();
    setSharing(true);
    try {
      if (navigator.share) {
        const file = await getFileFromUrl(imageUrl);
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: title,
            text: caption,
          });
          setSharing(false);
          return;
        } else {
          await navigator.share({
            title: title,
            text: caption,
          });
          setSharing(false);
          return;
        }
      }
    } catch (e) {
      console.log('Share dismissed or failed', e);
    }
    setSharing(false);
    // Fallback: trigger download
    handleDownload();
  };

  // 2. Direct WhatsApp share
  const handleWhatsAppShare = async () => {
    playClickSound();
    try {
      if (navigator.share) {
        const file = await getFileFromUrl(imageUrl, 'patrol_whatsapp_snap.jpg');
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: title,
            text: `${title}\n${caption}`,
          });
          return;
        }
      }
    } catch (e) {
      console.log('Native share fallback to direct WA link', e);
    }

    // Direct WhatsApp web link
    const waText = encodeURIComponent(`🚨 ${title}\n${caption}\n(Patrol Operations Guard Capture)`);
    window.open(`https://api.whatsapp.com/send?text=${waText}`, '_blank');
  };

  // 3. Direct Facebook share
  const handleFacebookShare = () => {
    playClickSound();
    const text = encodeURIComponent(`${title} - ${caption}`);
    window.open(`https://www.facebook.com/sharer/sharer.php?quote=${text}`, '_blank');
  };

  // 4. Direct Twitter / X share
  const handleTwitterShare = () => {
    playClickSound();
    const text = encodeURIComponent(`🚨 ${title} - ${caption}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  // 5. Direct Telegram share
  const handleTelegramShare = () => {
    playClickSound();
    const text = encodeURIComponent(`🚨 ${title}\n${caption}`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${text}`, '_blank');
  };

  // 6. Direct Image Download
  const handleDownload = () => {
    playClickSound();
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `patrol_capture_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-neutral-900/90 backdrop-blur-md p-2.5 rounded-2xl border border-neutral-800 shadow-xl space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
          <Share2 className="w-3 h-3 text-amber-400" />
          <span>Share Captured Picture</span>
        </span>
        <span className="text-[9px] text-neutral-500 font-mono">WhatsApp • Social • Download</span>
      </div>

      {/* Small compact share icons row */}
      <div className="flex items-center justify-between gap-1.5 overflow-x-auto pt-0.5 pb-0.5">
        {/* WhatsApp Small Button */}
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="bg-emerald-600/90 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all shrink-0 shadow-xs active:scale-95"
          title="Share to WhatsApp"
        >
          {/* Small WhatsApp Icon */}
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M12.031 2c-5.517 0-9.993 4.476-9.993 9.993 0 1.763.459 3.479 1.332 4.996L2 22l5.129-1.343c1.464.798 3.111 1.218 4.902 1.218 5.517 0 9.993-4.476 9.993-9.993 0-5.517-4.476-9.982-9.993-9.982zm0 18.293c-1.583 0-3.133-.426-4.484-1.233l-.322-.192-3.332.872.888-3.248-.211-.336a8.255 8.255 0 01-1.265-4.383c0-4.568 3.718-8.286 8.286-8.286 4.568 0 8.286 3.718 8.286 8.286 0 4.568-3.718 8.286-8.286 8.286z"/>
          </svg>
          <span>WhatsApp</span>
        </button>

        {/* Facebook Small Button */}
        <button
          type="button"
          onClick={handleFacebookShare}
          className="bg-blue-600/90 hover:bg-blue-500 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all shrink-0 shadow-xs active:scale-95"
          title="Share to Facebook"
        >
          {/* Small Facebook Icon */}
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
          <span>Facebook</span>
        </button>

        {/* X / Twitter Small Button */}
        <button
          type="button"
          onClick={handleTwitterShare}
          className="bg-neutral-800 hover:bg-neutral-700 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 border border-neutral-700 transition-all shrink-0 shadow-xs active:scale-95"
          title="Share to X"
        >
          {/* Small X Icon */}
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
          <span>X</span>
        </button>

        {/* Telegram Small Button */}
        <button
          type="button"
          onClick={handleTelegramShare}
          className="bg-sky-600/90 hover:bg-sky-500 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all shrink-0 shadow-xs active:scale-95"
          title="Share to Telegram"
        >
          {/* Small Telegram Icon */}
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/>
          </svg>
          <span>Telegram</span>
        </button>

        {/* Native Mobile Share Sheet Small Button */}
        <button
          type="button"
          onClick={handleNativeShare}
          disabled={sharing}
          className="bg-amber-500/90 hover:bg-amber-400 text-neutral-950 px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold flex items-center gap-1 transition-all shrink-0 shadow-xs active:scale-95"
          title="More Share Apps"
        >
          <Share2 className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{sharing ? 'Opening...' : 'Share Sheet'}</span>
        </button>

        {/* Download Button */}
        <button
          type="button"
          onClick={handleDownload}
          className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 border border-neutral-700 transition-all shrink-0 active:scale-95"
          title="Download image file"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5" />}
          <span>{copied ? 'Downloaded' : 'Save File'}</span>
        </button>
      </div>
    </div>
  );
}
