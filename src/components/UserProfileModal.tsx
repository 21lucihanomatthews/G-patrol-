import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { User, Camera, Save, X, Check, Shield, Phone, Mail, BadgeCheck, MapPin, AlertCircle } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_PROFILE: UserProfile = {
  fullName: 'Officer Matthews',
  badgeNumber: 'GUARD-4892',
  email: '21lucihanomatthews@gmail.com',
  phone: '+27 82 555 0192',
  sector: 'Sector A - Main Campus',
  role: 'Senior Patrol Officer',
  emergencyContactName: 'Sarah Matthews (Spouse)',
  emergencyContactPhone: '+27 82 555 0199',
  profilePictureUrl: '',
  bio: 'Lead security officer responsible for perimeter checks, access control gates, and emergency dispatch logging.',
};

export function UserProfileModal({ isOpen, onClose }: UserProfileModalProps) {
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('patrol_user_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse user profile', e);
      }
    }
    return DEFAULT_PROFILE;
  });

  const [savedToast, setSavedToast] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    localStorage.setItem('patrol_user_profile', JSON.stringify(profile));
  }, [profile]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfile((prev) => ({
          ...prev,
          profilePictureUrl: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('patrol_user_profile', JSON.stringify(profile));
    setIsEditing(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden relative">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-900 text-white shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold">Officer Profile & Information</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Saved Success Toast */}
        {savedToast && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 shrink-0 animate-fade-in">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Profile details saved successfully!</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Profile Picture Upload Section */}
          <div className="flex flex-col items-center justify-center text-center space-y-3">
            <div className="relative group">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-neutral-900 bg-neutral-100 flex items-center justify-center shadow-lg relative">
                {profile.profilePictureUrl ? (
                  <img
                    src={profile.profilePictureUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-neutral-800 to-neutral-950 text-white flex items-center justify-center text-2xl font-bold">
                    {profile.fullName.split(' ').map((n) => n[0]).join('') || 'OM'}
                  </div>
                )}
              </div>

              {/* Upload Button overlay */}
              <label className="absolute bottom-0 right-0 bg-amber-400 hover:bg-amber-300 text-neutral-950 p-2.5 rounded-full shadow-md cursor-pointer transition-transform hover:scale-105 border-2 border-white">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <h4 className="text-lg font-bold text-neutral-900">{profile.fullName}</h4>
              <p className="text-xs text-neutral-500 font-mono flex items-center justify-center gap-1 mt-0.5">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{profile.badgeNumber} • {profile.role}</span>
              </p>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs font-semibold px-4 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 transition-colors border border-neutral-200"
            >
              {isEditing ? 'Cancel Editing' : 'Edit Personal Information'}
            </button>
          </div>

          {/* View or Form Mode */}
          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.fullName}
                    onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Badge / ID Number
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.badgeNumber}
                    onChange={(e) => setProfile({ ...profile, badgeNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Role / Position
                  </label>
                  <input
                    type="text"
                    value={profile.role}
                    onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Assigned Sector
                  </label>
                  <input
                    type="text"
                    value={profile.sector}
                    onChange={(e) => setProfile({ ...profile, sector: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    value={profile.emergencyContactName}
                    onChange={(e) => setProfile({ ...profile, emergencyContactName: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                    Emergency Phone
                  </label>
                  <input
                    type="text"
                    value={profile.emergencyContactPhone}
                    onChange={(e) => setProfile({ ...profile, emergencyContactPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 uppercase tracking-wider mb-1">
                  Notes / Duty Bio
                </label>
                <textarea
                  rows={2}
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-neutral-900 text-white font-bold rounded-xl text-xs hover:bg-neutral-800 transition-colors shadow-md flex items-center justify-center gap-2 mt-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Profile Information</span>
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 space-y-2.5 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-neutral-200/60">
                  <span className="text-neutral-500 font-medium">Status:</span>
                  <span className="font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    On Duty Active
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-neutral-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-neutral-400" />
                    Email:
                  </span>
                  <span className="font-semibold text-neutral-900 truncate max-w-[180px]">{profile.email}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-neutral-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-neutral-400" />
                    Phone:
                  </span>
                  <span className="font-semibold text-neutral-900">{profile.phone}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-neutral-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                    Assigned Sector:
                  </span>
                  <span className="font-semibold text-neutral-900">{profile.sector}</span>
                </div>
              </div>

              <div className="bg-amber-50/80 p-3.5 rounded-2xl border border-amber-200/70 text-xs space-y-1">
                <span className="font-bold text-amber-900 uppercase text-[10px] tracking-wider block">
                  Emergency Contact
                </span>
                <div className="flex justify-between text-amber-950 font-semibold pt-0.5">
                  <span>{profile.emergencyContactName}</span>
                  <span>{profile.emergencyContactPhone}</span>
                </div>
              </div>

              {profile.bio && (
                <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 text-xs">
                  <span className="font-bold text-neutral-600 text-[10px] uppercase tracking-wider block mb-1">
                    Duty Notes
                  </span>
                  <p className="text-neutral-700 leading-relaxed">{profile.bio}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
