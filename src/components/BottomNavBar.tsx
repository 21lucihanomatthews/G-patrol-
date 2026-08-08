import React from 'react';
import { TabType } from '../types';
import { Calendar, Timer, Camera, Image as ImageIcon } from 'lucide-react';
import { playClickSound } from '../lib/audio';

interface BottomNavBarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

export function BottomNavBar({ activeTab, setActiveTab }: BottomNavBarProps) {
  const navItems: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'shifts', label: 'Shifts', icon: Calendar },
    { id: 'patrol', label: 'Patrol Time', icon: Timer },
    { id: 'capture', label: 'Capture', icon: Camera },
    { id: 'gallery', label: 'Gallery', icon: ImageIcon },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-neutral-200 py-2 px-4 z-45">
      <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                playClickSound();
                setActiveTab(item.id);
              }}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all ${
                isActive
                  ? 'text-neutral-900 bg-neutral-100 font-semibold scale-105'
                  : 'text-neutral-500 hover:text-neutral-800 hover:bg-neutral-50/50'
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
              <span className="text-[11px] mt-1 tracking-tight truncate w-full text-center">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
