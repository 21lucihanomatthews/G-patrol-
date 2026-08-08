import React from 'react';
import { Shield, X, Calendar, Clock, Camera, Image as ImageIcon, FileUp, User, CheckCircle2, Info, HardDrive } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  const features = [
    {
      icon: Calendar,
      title: 'Shift Schedule & Earnings Tracking',
      desc: 'Plan guard work shifts, log hourly rates, calculate automated salaries, and manage duty states (Upcoming, In Progress, Completed).',
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      icon: Clock,
      title: 'Patrol Times & Countdown Alarms',
      desc: 'Set precise patrol round schedules, active countdown timers, and loud audio alarm alerts to ensure checkpoints are never missed.',
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      icon: Camera,
      title: 'Full Screen Live Camera Capture',
      desc: 'Full screen live camera feed with on-screen HUD timestamp overlays to generate verified photo proof during guard patrols.',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      icon: ImageIcon,
      title: 'Patrol Photo & Proof Gallery',
      desc: 'Central gallery repository storing all captured guard images with title captions, dates, full screen viewer, and download tools.',
      color: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      icon: FileUp,
      title: 'Secure Document Vault (Multi-file)',
      desc: 'Safely upload and store multiple device files (SOP manuals, shift rosters, certificates, IDs) securely in local storage.',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      icon: User,
      title: 'Officer Profile & Credentials',
      desc: 'Personal information hub allowing guards to upload profile photos, edit badge numbers, assign emergency contacts, and set duty bios.',
      color: 'bg-neutral-100 text-neutral-800 border-neutral-300',
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden relative">
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-900 text-white shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold">About Patrol & Shift Manager</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Main Hero Header Banner */}
          <div className="bg-neutral-900 text-white p-5 rounded-2xl relative overflow-hidden text-center space-y-2 border border-neutral-800 shadow-md">
            <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto text-amber-400 border border-white/10">
              <Shield className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold tracking-tight text-white">
              Patrol & Shift Manager
            </h4>
            <p className="text-xs text-neutral-300 leading-relaxed max-w-md mx-auto">
              A comprehensive mobile-first security field operations platform engineered for officers, guards, and supervisors to digitize shift logging, patrol alarms, photo proof, document vault storage, and personal officer records.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2 text-[10px] text-neutral-400 font-mono">
              <span className="bg-neutral-800 px-2.5 py-1 rounded-full border border-neutral-700">
                Version 1.2.0
              </span>
              <span className="bg-neutral-800 px-2.5 py-1 rounded-full border border-neutral-700">
                Build 2026.08
              </span>
            </div>
          </div>

          {/* Detailed Features Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-neutral-600" />
              <span>Core Application Capabilities</span>
            </h4>

            <div className="grid grid-cols-1 gap-2.5">
              {features.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-neutral-50/80 rounded-2xl border border-neutral-200/80 flex gap-3 items-start"
                  >
                    <div className={`p-2 rounded-xl border shrink-0 ${feat.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-neutral-900">{feat.title}</h5>
                      <p className="text-[11px] text-neutral-500 mt-0.5 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Privacy & Storage Guarantee */}
          <div className="bg-emerald-50/80 p-4 rounded-2xl border border-emerald-200/80 space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Offline Data Privacy & Local Persistence</span>
            </div>
            <p className="text-[11px] text-emerald-900 leading-relaxed">
              All profile information, captured patrol snapshots, alarm schedules, and uploaded device documents remain encrypted and saved directly on your local device.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-neutral-800 transition-colors shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
