import React, { useState, useEffect } from 'react';
import { SavedImage } from '../types';
import { Trash2, ChevronLeft, ChevronRight, X, ImageIcon, Maximize2 } from 'lucide-react';
import { ShareBar } from './ShareBar';

interface GalleryViewProps {
  images: SavedImage[];
  onDeleteImage: (id: string) => void;
}

export function GalleryView({ images, onDeleteImage }: GalleryViewProps) {
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null);

  // Touch Swipe State
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  // Keyboard Navigation for Fullscreen View
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (fullscreenIndex === null) return;

      if (e.key === 'ArrowLeft') {
        goToPrevious();
      } else if (e.key === 'ArrowRight') {
        goToNext();
      } else if (e.key === 'Escape') {
        setFullscreenIndex(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenIndex, images.length]);

  const goToPrevious = () => {
    if (fullscreenIndex === null || images.length === 0) return;
    setFullscreenIndex((prev) => (prev! === 0 ? images.length - 1 : prev! - 1));
  };

  const goToNext = () => {
    if (fullscreenIndex === null || images.length === 0) return;
    setFullscreenIndex((prev) => (prev! === images.length - 1 ? 0 : prev! + 1));
  };

  // Swipe Gesture Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    const distance = touchStartX - touchEndX;
    const isLeftSwipe = distance > 40;
    const isRightSwipe = distance < -40;

    if (isLeftSwipe) {
      goToNext();
    } else if (isRightSwipe) {
      goToPrevious();
    }
  };

  const currentImage = fullscreenIndex !== null ? images[fullscreenIndex] : null;

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-neutral-900">Saved Gallery</h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            {images.length === 1 ? '1 Saved Image' : `${images.length} Saved Images`}
          </p>
        </div>
      </div>

      {images.length === 0 ? (
        <div className="text-center py-20 bg-neutral-50 rounded-3xl border border-dashed border-neutral-200 space-y-3">
          <div className="w-14 h-14 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto text-neutral-400">
            <ImageIcon className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-800">No images saved yet</h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-xs mx-auto">
              Use the Capture tab to take photos in full screen and save them here.
            </p>
          </div>
        </div>
      ) : (
        /* Grid showing ONLY saved images */
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <div
              key={img.id}
              onClick={() => setFullscreenIndex(idx)}
              className="group relative bg-neutral-900 rounded-2xl overflow-hidden aspect-square border border-neutral-200/80 shadow-xs cursor-pointer hover:border-neutral-400 transition-all"
            >
              <img
                src={img.url}
                alt={img.title || 'Saved picture'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3 text-white">
                <div className="flex justify-end">
                  <span className="p-1.5 bg-black/50 rounded-lg backdrop-blur-xs text-white">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono opacity-90 truncate">{img.timestamp}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteImage(img.id);
                    }}
                    className="p-1.5 bg-red-600/80 hover:bg-red-600 rounded-lg text-white transition-colors"
                    title="Delete image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FULL SCREEN LIGHTBOX MODAL WITH SWIPE LEFT / RIGHT */}
      {currentImage && fullscreenIndex !== null && (
        <div
          className="fixed inset-0 bg-black/95 backdrop-blur-md z-50 flex flex-col justify-between p-4 sm:p-6 select-none animate-fade-in"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white z-10">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold bg-neutral-800 px-3 py-1.5 rounded-full border border-neutral-700">
                {fullscreenIndex + 1} / {images.length}
              </span>
              <span className="text-xs text-neutral-400 hidden sm:inline">
                {currentImage.timestamp}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onDeleteImage(currentImage.id);
                  if (images.length <= 1) {
                    setFullscreenIndex(null);
                  } else {
                    goToNext();
                  }
                }}
                className="p-2.5 bg-neutral-800 hover:bg-red-600/80 text-white rounded-full transition-colors"
                title="Delete image"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setFullscreenIndex(null)}
                className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-full transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Image Viewport with Nav Arrows */}
          <div className="flex-1 my-2 relative flex items-center justify-center overflow-hidden">
            {images.length > 1 && (
              <button
                onClick={goToPrevious}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 hover:bg-black/90 text-white rounded-full backdrop-blur-xs transition-transform active:scale-95 border border-white/10"
                title="Previous image (Swipe right)"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={currentImage.url}
              alt="Saved Fullscreen View"
              className="max-h-full max-w-full object-contain rounded-xl shadow-2xl transition-all duration-200"
            />

            {images.length > 1 && (
              <button
                onClick={goToNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/60 hover:bg-black/90 text-white rounded-full backdrop-blur-xs transition-transform active:scale-95 border border-white/10"
                title="Next image (Swipe left)"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Social Media Sharing Bar */}
          <div className="max-w-md mx-auto w-full z-10 my-1">
            <ShareBar
              imageUrl={currentImage.url}
              title={currentImage.title || 'Patrol Saved Image'}
              caption={`Patrol Operations Saved Snap (${currentImage.timestamp})`}
            />
          </div>

          {/* Bottom Swipe Indicator */}
          <div className="text-center text-neutral-400 text-[10px] py-0.5 z-10 flex items-center justify-center gap-2">
            <span>Swipe left / right or use arrow buttons to navigate</span>
          </div>
        </div>
      )}
    </div>
  );
}
