import React, { useState, useEffect } from 'react';
import {
  Shield,
  X,
  DollarSign,
  TrendingUp,
  Users,
  CheckCircle2,
  XCircle,
  Eye,
  FileCheck,
  Check,
  Ban,
  Activity,
  Calendar,
  Search,
  Maximize2,
  AlertCircle,
  Image,
  Upload
} from 'lucide-react';
import { playClickSound, playSuccessSound } from '../lib/audio';
import { setProUserStatus } from '../lib/subscription';
import { addNotification } from '../lib/notifications';
import { getAppSettings, saveAppSettings, CURRENCY_OPTIONS } from '../lib/settings';
import { 
  fetchUsersFromFirestore, 
  fetchProofsFromFirestore, 
  syncProofToFirestore, 
  fetchShiftsFromFirestore,
  clearUsersFromFirestore,
  clearShiftsFromFirestore,
  clearProofsFromFirestore
} from '../lib/firebaseClient';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface ProofDocument {
  id: string;
  userName: string;
  badgeNumber: string;
  documentTitle: string;
  amount: number;
  dateSubmitted: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  proofImageUrl: string;
  documentType: string;
}

const DEFAULT_PROOF_DOCUMENTS: ProofDocument[] = [];

export function AdminModal({ isOpen, onClose }: AdminModalProps) {
  const [proofDocs, setProofDocs] = useState<ProofDocument[]>(() => {
    try {
      const saved = localStorage.getItem('patrol_proof_documents');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse saved proof docs', e);
    }
    return DEFAULT_PROOF_DOCUMENTS;
  });

  const [activeTab, setActiveTab] = useState<'profit' | 'users' | 'proofs' | 'wallpaper'>('profit');
  const [selectedFullScreenDoc, setSelectedFullScreenDoc] = useState<ProofDocument | null>(null);
  const [docFilter, setDocFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [showRejectInputFor, setShowRejectInputFor] = useState<string | null>(null);
  const [adminToast, setAdminToast] = useState<string | null>(null);

  const [wallpaperUrl, setWallpaperUrl] = useState<string>(() => getAppSettings().wallpaperUrl || '');
  const [blurLevel, setBlurLevel] = useState<number>(() => getAppSettings().blurLevel ?? 0);
  const [appNameInput, setAppNameInput] = useState<string>(() => getAppSettings().appName || 'Patrol & Shift Operations');
  const [selectedCurrency, setSelectedCurrency] = useState<string>(() => getAppSettings().currency || 'ZAR');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoMessage, setPromoMessage] = useState('');

  const [liveShiftsTotal, setLiveShiftsTotal] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('patrol_shift_records');
      if (saved) {
        const shifts = JSON.parse(saved);
        if (Array.isArray(shifts) && shifts.length > 0) {
          return shifts.reduce((acc, s) => acc + (Number(s.salary) || 0), 0);
        }
      }
    } catch (e) {}
    return 24850.00;
  });

  const [registeredUsersList, setRegisteredUsersList] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('gpatrol_registered_users');
      if (saved) {
        const users = JSON.parse(saved);
        if (Array.isArray(users) && users.length > 0) {
          return users;
        }
      }
    } catch (e) {}
    return [];
  });

  const handleSaveAppName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appNameInput.trim()) return;
    saveAppSettings({ appName: appNameInput.trim() });
    playSuccessSound();
    setAdminToast('App Name Updated Successfully!');
    setTimeout(() => setAdminToast(null), 2500);
  };

  const handleSaveCurrency = (e: React.FormEvent) => {
    e.preventDefault();
    const option = CURRENCY_OPTIONS.find(c => c.code === selectedCurrency);
    if (option) {
      saveAppSettings({ currency: option.code, currencySymbol: option.symbol });
      playSuccessSound();
      setAdminToast(`Currency updated to ${option.name}! Instant update applied.`);
      setTimeout(() => setAdminToast(null), 3000);
    }
  };

  const handleSendPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoTitle.trim() || !promoMessage.trim()) return;
    addNotification({
      title: promoTitle.trim(),
      message: promoMessage.trim(),
      type: 'info',
    });
    playSuccessSound();
    setPromoTitle('');
    setPromoMessage('');
    setAdminToast('Promotional Notification Sent to Bell Feature!');
    setTimeout(() => setAdminToast(null), 2500);
  };

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setWallpaperUrl(result);
          saveAppSettings({ wallpaperUrl: result });
          playSuccessSound();
          setAdminToast('App Wallpaper Uploaded Successfully!');
          setTimeout(() => setAdminToast(null), 2500);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBlurChange = (val: number) => {
    setBlurLevel(val);
    saveAppSettings({ blurLevel: val });
  };

  const handleRemoveWallpaper = () => {
    playClickSound();
    setWallpaperUrl('');
    setBlurLevel(0);
    saveAppSettings({ wallpaperUrl: '', blurLevel: 0 });
    setAdminToast('Wallpaper removed');
    setTimeout(() => setAdminToast(null), 2000);
  };

  const handleResetProfitData = async () => {
    playClickSound();
    if (confirm('Are you sure you want to reset all shift revenue and proof documents? This cannot be undone.')) {
      localStorage.removeItem('patrol_shift_records');
      localStorage.removeItem('patrol_proof_documents');
      setProofDocs([]);
      setLiveShiftsTotal(0);
      await clearShiftsFromFirestore();
      await clearProofsFromFirestore();
      window.dispatchEvent(new Event('shifts_updated'));
      window.dispatchEvent(new Event('proof_documents_updated'));
      setAdminToast('All profit and shift data reset successfully.');
      setTimeout(() => setAdminToast(null), 2500);
    }
  };

  const handleResetUsers = async () => {
    playClickSound();
    if (confirm('Are you sure you want to delete all registered users? This cannot be undone.')) {
      localStorage.removeItem('gpatrol_registered_users');
      setRegisteredUsersList([]);
      await clearUsersFromFirestore();
      setAdminToast('All active users reset successfully.');
      setTimeout(() => setAdminToast(null), 2500);
    }
  };

  const loadProofDocs = () => {
    try {
      const saved = localStorage.getItem('patrol_proof_documents');
      if (saved) {
        setProofDocs(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load proof docs', e);
    }
  };

  useEffect(() => {
    loadProofDocs();
    const handleUpdated = () => {
      loadProofDocs();
    };
    window.addEventListener('proof_documents_updated', handleUpdated);
    return () => {
      window.removeEventListener('proof_documents_updated', handleUpdated);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      // Reload shifts total
      let localSum = 0;
      try {
        const savedShifts = localStorage.getItem('patrol_shift_records');
        if (savedShifts) {
          const shifts = JSON.parse(savedShifts);
          if (Array.isArray(shifts)) {
            localSum = shifts.reduce((acc, s) => acc + (Number(s.salary) || 0), 0);
            setLiveShiftsTotal(localSum);
          }
        }
      } catch (e) {}
      
      // Fetch shifts from Firestore
      fetchShiftsFromFirestore().then(remoteShifts => {
        if (remoteShifts && remoteShifts.length > 0) {
          const remoteSum = remoteShifts.reduce((acc, s) => acc + (Number(s.salary) || 0), 0);
          setLiveShiftsTotal(Math.max(localSum, remoteSum));
        }
      });

      // Reload registered users from localStorage & Firestore
      try {
        const savedUsers = localStorage.getItem('gpatrol_registered_users');
        let localUsers = savedUsers ? JSON.parse(savedUsers) : [];
        setRegisteredUsersList(localUsers);
      } catch (e) {}

      // Fetch from Firestore
      fetchUsersFromFirestore().then(remoteUsers => {
        if (remoteUsers && remoteUsers.length > 0) {
          setRegisteredUsersList(prev => {
            const combined = [...prev];
            remoteUsers.forEach(ru => {
              if (!combined.some(u => u.email === ru.email)) {
                combined.push(ru);
              }
            });
            return combined;
          });
        }
      });

      // Fetch proofs from Firestore
      fetchProofsFromFirestore().then(remoteProofs => {
        if (remoteProofs && remoteProofs.length > 0) {
          setProofDocs(prev => {
            const combined = [...prev];
            remoteProofs.forEach(rp => {
              if (!combined.some(p => p.id === rp.id)) {
                combined.push(rp);
              }
            });
            return combined;
          });
        }
      });
    }
  }, [isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('patrol_proof_documents', JSON.stringify(proofDocs));
    } catch (e) {
      console.error('Failed to save proof docs', e);
    }
  }, [proofDocs]);

  if (!isOpen) return null;

  const verifiedPaymentsTotal = proofDocs.filter(d => d.status === 'Approved').reduce((acc, curr) => acc + curr.amount, 0);
  const totalAppProfit = liveShiftsTotal + verifiedPaymentsTotal;
  const platformCommission = Math.round(totalAppProfit * 0.12) + (registeredUsersList.length * 150);
  const netAppProfit = totalAppProfit + platformCommission;

  const handleApprove = (id: string) => {
    playSuccessSound();
    let approvedDocName = 'Proof Document';
    setProofDocs((prev) =>
      prev.map((doc) => {
        if (doc.id === id) {
          approvedDocName = doc.documentTitle;
          return { ...doc, status: 'Approved' };
        }
        return doc;
      })
    );
    if (selectedFullScreenDoc && selectedFullScreenDoc.id === id) {
      setSelectedFullScreenDoc((prev) => prev ? { ...prev, status: 'Approved' } : null);
    }

    // Automatically grant Pro user status and notify user in bell menu!
    setProUserStatus(true);

    addNotification({
      title: '🎉 Payment Proof Approved!',
      message: `Your proof of payment (${approvedDocName}) for Capitec transfer (Acc: 1334067366) has been approved by Admin! PRO Access is now unlocked with a green mark at the top corner.`,
      type: 'success',
    });

    setAdminToast('Document Approved & Pro Subscription Activated!');
    setTimeout(() => setAdminToast(null), 2500);
  };

  const handleReject = (id: string) => {
    playClickSound();
    const reason = rejectReasonInput.trim() || 'Document clarity issue or unverified payment amount';
    let rejectedDocName = 'Proof Document';
    setProofDocs((prev) =>
      prev.map((doc) => {
        if (doc.id === id) {
          rejectedDocName = doc.documentTitle;
          return { ...doc, status: 'Rejected', rejectionReason: reason };
        }
        return doc;
      })
    );
    if (selectedFullScreenDoc && selectedFullScreenDoc.id === id) {
      setSelectedFullScreenDoc((prev) => prev ? { ...prev, status: 'Rejected', rejectionReason: reason } : null);
    }

    addNotification({
      title: 'Payment Verification Notice',
      message: `Your proof of payment (${rejectedDocName}) was reviewed and rejected by admin. Reason: "${reason}". Please re-upload a valid receipt.`,
      type: 'rejection',
    });

    setShowRejectInputFor(null);
    setRejectReasonInput('');
    setAdminToast('Document Status Updated to Rejected');
    setTimeout(() => setAdminToast(null), 2500);
  };

  const filteredDocs = proofDocs.filter((doc) => {
    if (docFilter === 'All') return true;
    return doc.status === docFilter;
  });

  return (
    <div className="fixed inset-0 bg-neutral-950/90 backdrop-blur-md z-50 flex flex-col p-0 sm:p-2 animate-fade-in">
      <div className="bg-white w-full h-full sm:rounded-2xl flex flex-col shadow-2xl border border-neutral-200 overflow-hidden relative max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="px-3 py-2 border-b border-neutral-800 flex items-center justify-between bg-neutral-900 text-white shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-400/20 text-amber-400 rounded-lg border border-amber-400/30">
              <Shield className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold tracking-tight">Admin Command Console</h3>
            </div>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 border border-neutral-700"
          >
            <span>Exit</span>
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-neutral-200 bg-neutral-50 px-2 pt-1.5 gap-1 shrink-0 overflow-x-auto no-scrollbar">
          <button
            onClick={() => {
              playClickSound();
              setActiveTab('profit');
            }}
            className={`px-2 py-1.5 text-[10px] font-bold rounded-t-lg transition-all flex items-center gap-1 border-b-2 ${
              activeTab === 'profit'
                ? 'bg-white text-neutral-900 border-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 border-transparent'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            {activeTab === 'profit' && <span>App Profit</span>}
          </button>

          <button
            onClick={() => {
              playClickSound();
              setActiveTab('users');
            }}
            className={`px-2 py-1.5 text-[10px] font-bold rounded-t-lg transition-all flex items-center gap-1 border-b-2 ${
              activeTab === 'users'
                ? 'bg-white text-neutral-900 border-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            {activeTab === 'users' && <span>Users ({registeredUsersList.length})</span>}
          </button>

          <button
            onClick={() => {
              playClickSound();
              setActiveTab('proofs');
            }}
            className={`px-2 py-1.5 text-[10px] font-bold rounded-t-lg transition-all flex items-center gap-1 border-b-2 ${
              activeTab === 'proofs'
                ? 'bg-white text-neutral-900 border-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 border-transparent'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            {activeTab === 'proofs' && <span>Proofs ({proofDocs.filter((d) => d.status === 'Pending').length})</span>}
          </button>

          <button
            onClick={() => {
              playClickSound();
              setActiveTab('wallpaper');
            }}
            className={`px-2 py-1.5 text-[10px] font-bold rounded-t-lg transition-all flex items-center gap-1 border-b-2 ${
              activeTab === 'wallpaper'
                ? 'bg-white text-neutral-900 border-neutral-900 shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-800 border-transparent'
            }`}
          >
            <Image className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            {activeTab === 'wallpaper' && <span>Wallpaper</span>}
          </button>
        </div>

        {/* Admin Action Toast */}
        {adminToast && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 shrink-0 animate-fade-in">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{adminToast}</span>
          </div>
        )}

        {/* Scrollable Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: TOTAL APP PROFIT */}
          {activeTab === 'profit' && (
            <div className="space-y-4">
              <div className="bg-neutral-900 text-white p-5 rounded-2xl shadow-md space-y-3 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">
                      Admin Financial Dashboard
                    </span>
                    <h4 className="text-2xl font-bold tracking-tight text-white mt-0.5">
                      R {netAppProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </h4>
                    <p className="text-xs text-neutral-400 mt-0.5">Total Combined App Revenue & Platform Earnings</p>
                  </div>
                  <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-800">
                  <div className="bg-neutral-800/80 p-2.5 rounded-xl border border-neutral-700/60">
                    <span className="text-[10px] text-neutral-400 block font-medium">Shift Revenue</span>
                    <span className="text-sm font-bold text-white">R {totalAppProfit.toLocaleString()}</span>
                  </div>
                  <div className="bg-neutral-800/80 p-2.5 rounded-xl border border-neutral-700/60">
                    <span className="text-[10px] text-neutral-400 block font-medium">Platform Service Fees</span>
                    <span className="text-sm font-bold text-emerald-400">R {platformCommission.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Revenue Breakdown */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                  Revenue Performance Metrics
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-neutral-500 block font-medium">Verified Payments</span>
                      <span className="text-base font-bold text-neutral-900">
                        R {proofDocs.filter(d => d.status === 'Approved').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString()}
                      </span>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  </div>

                  <div className="bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-neutral-500 block font-medium">Pending Approvals</span>
                      <span className="text-base font-bold text-amber-700">
                        R {proofDocs.filter(d => d.status === 'Pending').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString()}
                      </span>
                    </div>
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleResetProfitData}
                  className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs border border-red-200 transition-colors"
                >
                  Reset All Balance & Profit Data
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE ACTIVE USERS */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="bg-emerald-950 text-white p-4 rounded-2xl border border-emerald-800/80 shadow-md flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-emerald-800 text-emerald-300 rounded-xl flex items-center justify-center">
                      <Activity className="w-5 h-5" />
                    </div>
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full animate-ping" />
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Live Active Users & Officers</h4>
                    <p className="text-[11px] text-emerald-300">
                      {registeredUsersList.length} Registered User Account{registeredUsersList.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-500 text-neutral-950 text-xs font-extrabold px-3 py-1 rounded-full">
                  LIVE
                </span>
              </div>

              {/* Registered Accounts Section */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                  Real Registered User Accounts ({registeredUsersList.length})
                </h4>

                {registeredUsersList.length === 0 ? (
                  <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200 text-neutral-500 text-xs text-center">
                    No registered user accounts yet. Register an account from the login screen to see it here!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {registeredUsersList.map((usr, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-blue-600 text-white font-bold rounded-xl flex items-center justify-center text-xs">
                            {usr.email ? usr.email[0].toUpperCase() : 'U'}
                          </div>
                          <div>
                            <h5 className="font-bold text-xs text-neutral-900">{usr.email}</h5>
                            <p className="text-[10px] text-neutral-500 font-mono">
                              Registered: {usr.registeredAt ? new Date(usr.registeredAt).toLocaleString() : 'Recent'}
                            </p>
                          </div>
                        </div>

                        <span className="inline-block text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          Active Account
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                  Realtime Active Users
                </h4>

                <div className="space-y-2">
                  {registeredUsersList.map((user, idx) => (
                    <div
                      key={`guard-${idx}`}
                      className="p-3 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-neutral-900 text-white font-bold rounded-xl flex items-center justify-center text-xs">
                          {user.email ? user.email[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <h5 className="font-bold text-xs text-neutral-900">{user.email}</h5>
                          <p className="text-[10px] text-neutral-500 font-mono">
                            Online Now
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Active User
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleResetUsers}
                  className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-xl text-xs border border-red-200 transition-colors"
                >
                  Clear All Registered Users
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PROOF OF PAYMENT DOCUMENTS */}
          {activeTab === 'proofs' && (
            <div className="space-y-3">
              {/* Filter controls */}
              <div className="flex items-center justify-between gap-2 bg-neutral-100 p-1.5 rounded-xl text-xs">
                {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      playClickSound();
                      setDocFilter(f);
                    }}
                    className={`flex-1 py-1 rounded-lg font-bold transition-all ${
                      docFilter === f
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Documents List */}
              {filteredDocs.length === 0 ? (
                <div className="text-center py-8 bg-neutral-50 rounded-2xl border border-neutral-200 text-neutral-400 text-xs">
                  No proof documents in this status.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 bg-white rounded-2xl border border-neutral-200/80 shadow-2xs space-y-3 hover:border-neutral-300 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-neutral-900">{doc.userName}</span>
                            <span className="text-[10px] text-neutral-400 font-mono">({doc.badgeNumber})</span>
                          </div>
                          <p className="text-xs font-semibold text-neutral-700 mt-0.5">{doc.documentTitle}</p>
                          <p className="text-[10px] text-neutral-500 mt-0.5">
                            {doc.documentType} • Submitted: {doc.dateSubmitted}
                          </p>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            doc.status === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : doc.status === 'Rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {doc.status}
                        </span>
                      </div>

                      {/* Rejection reason if any */}
                      {doc.status === 'Rejected' && doc.rejectionReason && (
                        <div className="bg-red-50 p-2 rounded-xl text-[11px] text-red-800 border border-red-200/60 font-medium">
                          <strong>Rejection Note:</strong> {doc.rejectionReason}
                        </div>
                      )}

                      {/* Actions Bar */}
                      <div className="flex items-center justify-between pt-1 border-t border-neutral-100 text-xs">
                        <span className="font-bold text-neutral-900">
                          R {doc.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {/* Full Screen Viewer button */}
                          <button
                            onClick={() => {
                              playClickSound();
                              setSelectedFullScreenDoc(doc);
                            }}
                            className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-[11px] font-semibold transition-colors flex items-center gap-1"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>View Full Screen</span>
                          </button>

                          {/* Approve / Reject controls */}
                          {doc.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(doc.id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>

                              <button
                                onClick={() => {
                                  playClickSound();
                                  setShowRejectInputFor(showRejectInputFor === doc.id ? null : doc.id);
                                }}
                                className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Reject Reason input drawer */}
                      {showRejectInputFor === doc.id && (
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200 space-y-2 animate-fade-in">
                          <label className="block text-[10px] font-bold uppercase text-neutral-600">
                            Specify Rejection Reason
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Unreadable receipt, amount discrepancy..."
                            value={rejectReasonInput}
                            onChange={(e) => setRejectReasonInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-neutral-300 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => setShowRejectInputFor(null)}
                              className="px-2.5 py-1 bg-neutral-200 text-neutral-700 rounded-lg text-[10px] font-medium"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleReject(doc.id)}
                              className="px-3 py-1 bg-red-600 text-white rounded-lg text-[10px] font-bold shadow-xs"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: APP CONFIG & NOTIFICATIONS */}
          {activeTab === 'wallpaper' && (
            <div className="space-y-4 animate-fade-in max-w-xl mx-auto">
              {/* APP NAME CONFIGURATION */}
              <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-blue-100 text-blue-800 rounded-xl">
                    <Shield className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-neutral-900 text-sm">Change App Name</h4>
                    <p className="text-[11px] text-neutral-500">Update the application brand name displayed in the top header</p>
                  </div>
                </div>

                <form onSubmit={handleSaveAppName} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-neutral-700">Application Name</label>
                    <input
                      type="text"
                      value={appNameInput}
                      onChange={(e) => setAppNameInput(e.target.value)}
                      placeholder="e.g. Patrol & Shift Operations Pro"
                      className="w-full px-3 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
                  >
                    Save & Apply App Name
                  </button>
                </form>
              </div>

              {/* CURRENCY CONFIGURATION */}
              <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-neutral-900 text-sm">Change App Currency</h4>
                    <p className="text-[11px] text-neutral-500">Instantly update currency symbol & values across all app views</p>
                  </div>
                </div>

                <form onSubmit={handleSaveCurrency} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-neutral-700">Select Currency</label>
                    <select
                      value={selectedCurrency}
                      onChange={(e) => setSelectedCurrency(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} ({c.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
                  >
                    Save & Apply Currency Instantly
                  </button>
                </form>
              </div>

              {/* PROMOTIONAL NOTIFICATION BROADCASTER */}
              <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl">
                    <FileCheck className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-neutral-900 text-sm">Send Promotional Notification to Bell Feature</h4>
                    <p className="text-[11px] text-neutral-500">Broadcast a promotional or alert message to all users' notification bells</p>
                  </div>
                </div>

                <form onSubmit={handleSendPromo} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-neutral-700">Notification Title</label>
                    <input
                      type="text"
                      value={promoTitle}
                      onChange={(e) => setPromoTitle(e.target.value)}
                      placeholder="e.g. Special Weekend Patrol Bonus! 🎉"
                      className="w-full px-3 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-neutral-700">Message Content</label>
                    <textarea
                      rows={3}
                      value={promoMessage}
                      onChange={(e) => setPromoMessage(e.target.value)}
                      placeholder="Enter promotional message details here..."
                      className="w-full px-3 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
                  >
                    Send Promotional Broadcast to Bell
                  </button>
                </form>
              </div>

              {/* WALLPAPER & BLUR SETTINGS */}
              <div className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-indigo-100 text-indigo-800 rounded-xl">
                    <Image className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-neutral-900 text-sm">App Background Wallpaper & Blurry Effect</h4>
                    <p className="text-[11px] text-neutral-500">Upload a custom wallpaper from your device and configure blur intensity</p>
                  </div>
                </div>

                {/* Upload button */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-neutral-700">Upload Wallpaper Image</label>
                  <div className="flex items-center gap-3">
                    <label className="flex-1 cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors">
                      <Upload className="w-4 h-4 text-amber-400" />
                      <span>Select Image from Device</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleWallpaperUpload}
                        className="hidden"
                      />
                    </label>
                    {wallpaperUrl && (
                      <button
                        onClick={handleRemoveWallpaper}
                        className="py-3 px-4 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Preview box */}
                {wallpaperUrl && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between text-xs font-bold text-neutral-700">
                      <span>Wallpaper Preview & Blur Intensity</span>
                      <span className="text-[10px] text-neutral-500 font-mono">Blur: {blurLevel}px</span>
                    </div>

                    <div className="relative h-44 rounded-xl overflow-hidden border border-neutral-300 bg-neutral-950 flex items-center justify-center shadow-inner">
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-all"
                        style={{
                          backgroundImage: `url(${wallpaperUrl})`,
                          filter: `blur(${blurLevel}px)`,
                        }}
                      />
                      <div className="relative z-10 bg-black/60 text-white px-3 py-1.5 rounded-lg text-xs font-bold backdrop-blur-xs">
                        Live Blur Preview ({blurLevel}px)
                      </div>
                    </div>

                    {/* Blur Slider */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-neutral-600 font-semibold">
                        <span>Blur Effect Slider (0px - 20px)</span>
                        <span className="font-mono text-indigo-600 font-bold">{blurLevel} px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="20"
                        step="1"
                        value={blurLevel}
                        onChange={(e) => handleBlurChange(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex justify-end">
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="px-5 py-2 bg-neutral-900 text-white text-xs font-bold rounded-xl hover:bg-neutral-800 transition-colors shadow-xs"
          >
            Close Admin Console
          </button>
        </div>
      </div>

      {/* FULL SCREEN PROOF DOCUMENT VIEWER OVERLAY */}
      {selectedFullScreenDoc && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-60 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-neutral-800 relative">
            {/* Viewer Header */}
            <div className="px-6 py-4 bg-neutral-900 text-white flex items-center justify-between border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm sm:text-base">Full Screen Document Preview</h3>
              </div>
              <button
                onClick={() => {
                  playClickSound();
                  setSelectedFullScreenDoc(null);
                }}
                className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Viewer Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                <div>
                  <h4 className="font-bold text-base text-neutral-900">
                    {selectedFullScreenDoc.documentTitle}
                  </h4>
                  <p className="text-xs text-neutral-500 font-mono mt-0.5">
                    Officer: {selectedFullScreenDoc.userName} ({selectedFullScreenDoc.badgeNumber})
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs text-neutral-400 block uppercase font-bold">Document Value</span>
                  <span className="text-xl font-extrabold text-neutral-900">
                    R {selectedFullScreenDoc.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Full Image / Scan Document Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-neutral-300 bg-neutral-950 flex items-center justify-center min-h-[280px] sm:min-h-[360px] shadow-inner">
                <img
                  src={selectedFullScreenDoc.proofImageUrl}
                  alt={selectedFullScreenDoc.documentTitle}
                  className="w-full h-full object-contain max-h-[480px]"
                />
                <div className="absolute top-3 left-3 bg-black/70 text-white text-[10px] font-mono px-3 py-1 rounded-full backdrop-blur-xs">
                  HIGH-RES SCAN • VERIFIED
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500 font-semibold">Verification Status:</span>
                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full border ${
                      selectedFullScreenDoc.status === 'Approved'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : selectedFullScreenDoc.status === 'Rejected'
                        ? 'bg-red-100 text-red-800 border-red-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    {selectedFullScreenDoc.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => handleApprove(selectedFullScreenDoc.id)}
                    disabled={selectedFullScreenDoc.status === 'Approved'}
                    className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5 ${
                      selectedFullScreenDoc.status === 'Approved'
                        ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Approve Document</span>
                  </button>

                  <button
                    onClick={() => handleReject(selectedFullScreenDoc.id)}
                    disabled={selectedFullScreenDoc.status === 'Rejected'}
                    className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5 ${
                      selectedFullScreenDoc.status === 'Rejected'
                        ? 'bg-neutral-200 text-neutral-400 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                    }`}
                  >
                    <Ban className="w-4 h-4" />
                    <span>Reject Document</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
