import React, { useState, useEffect } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 5 seconds total duration = 5000ms
    const intervalTime = 50; // update every 50ms
    const totalTime = 5000;
    const increment = (intervalTime / totalTime) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            onComplete();
          }, 300);
          return 100;
        }
        return prev + increment;
      });
    }, intervalTime);

    const timeout = setTimeout(() => {
      clearInterval(timer);
      onComplete();
    }, totalTime);

    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-neutral-950 text-white flex flex-col items-center justify-center p-6 z-50 animate-fade-in select-none">
      <div className="relative z-10 max-w-sm w-full text-center space-y-8">
        {/* App Name Alone in White Color without logo */}
        <div>
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-white">
            ShiftGuard
          </h1>
        </div>

        {/* Progress bar */}
        <div className="space-y-2 pt-4">
          <div className="w-full bg-neutral-900 rounded-full h-2 overflow-hidden border border-neutral-800">
            <div
              className="bg-white h-full transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-neutral-400 font-mono">
            <span>Loading...</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onComplete}
            className="text-xs text-neutral-400 hover:text-white underline underline-offset-4 transition-colors"
          >
            Skip Splash Screen
          </button>
        </div>
      </div>
    </div>
  );
}
