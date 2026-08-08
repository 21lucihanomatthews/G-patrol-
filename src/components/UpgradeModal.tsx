import React, { useState, useEffect, useRef } from 'react';
import { Shield, X, Check, Zap, ArrowRight, Sparkles, AlertCircle, RefreshCw, Copy, FileUp, CheckCircle, Clock, Upload, FileText } from 'lucide-react';
import { isProUser, setProUserStatus, PRO_PRICE_TEXT, FREE_LIMITS } from '../lib/subscription';
import { playClickSound, playSuccessSound } from '../lib/audio';
import { addNotification } from '../lib/notifications';
import { ProofDocument } from './AdminModal';
import { syncProofToFirestore } from '../lib/firebaseClient';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  reasonText?: string | null;
}

export function UpgradeModal({ isOpen, onClose, reasonText }: UpgradeModalProps) {
  const [isPro, setIsPro] = useState<boolean>(() => isProUser());
  const [loading, setLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedBank, setCopiedBank] = useState(false);

  // Proof document upload state
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [fileNameInput, setFileNameInput] = useState<string>('');
  const [depositorName, setDepositorName] = useState<string>('Officer Matthews');
  const [submittingProof, setSubmittingProof] = useState(false);
  const [proofSubmitted, setProofSubmitted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsPro(isProUser());
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyBankDetails = () => {
    playClickSound();
    const details = `Capitec Bank Transfer\nAccount Name: Matthews\nAccount Number: 1334067366\nReference: R49,99`;
    navigator.clipboard.writeText(details);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProofFile(file);
      setFileNameInput(file.name);
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setProofPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        setProofPreviewUrl('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80');
      }
    }
  };

  const handleUseSampleScan = () => {
    playClickSound();
    setFileNameInput('Capitec_EFT_Payment_R49.99_Receipt.jpg');
    setProofPreviewUrl('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80');
  };

  const handleSubmitProof = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofPreviewUrl && !proofFile) {
      alert('Please upload a proof of payment file or use the sample receipt.');
      return;
    }

    playClickSound();
    setSubmittingProof(true);

    setTimeout(() => {
      let userBadge = 'GUARD-4892';
      let userName = depositorName.trim() || 'Officer Matthews';
      try {
        const savedProfile = localStorage.getItem('patrol_user_profile');
        if (savedProfile) {
          const parsed = JSON.parse(savedProfile);
          if (parsed.name) userName = parsed.name;
          if (parsed.badgeNumber) userBadge = parsed.badgeNumber;
        }
      } catch (err) {
        console.error('Failed to read profile', err);
      }

      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      const newProof: ProofDocument = {
        id: `proof-${Date.now()}`,
        userName,
        badgeNumber: userBadge,
        documentTitle: fileNameInput || 'Capitec_EFT_Transfer_R49.99.pdf',
        amount: 49.99,
        dateSubmitted: nowStr,
        status: 'Pending',
        proofImageUrl: proofPreviewUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
        documentType: 'Capitec Bank Transfer (R49,99)',
      };

      try {
        const saved = localStorage.getItem('patrol_proof_documents');
        const existing: ProofDocument[] = saved ? JSON.parse(saved) : [];
        const updated = [newProof, ...existing];
        localStorage.setItem('patrol_proof_documents', JSON.stringify(updated));
        syncProofToFirestore(newProof);
        window.dispatchEvent(new Event('proof_documents_updated'));
      } catch (e) {
        console.error('Failed to save proof document', e);
      }

      addNotification({
        title: 'Proof of Payment Under Review',
        message: `Your proof of payment for R49,99 Capitec transfer (Acc: 1334067366, Ref: R49,99) has been submitted and is currently under admin review.`,
        type: 'review',
      });

      setSubmittingProof(false);
      setProofSubmitted(true);
      playSuccessSound();

      setToastMsg('🎉 Proof of payment submitted! Check the notification bell at the top corner for status updates.');
      setTimeout(() => {
        setToastMsg(null);
      }, 4000);
    }, 1200);
  };

  const handleInstantDemoActivate = () => {
    playClickSound();
    setLoading(true);
    setTimeout(() => {
      setProUserStatus(true);
      setIsPro(true);
      setLoading(false);
      playSuccessSound();
      addNotification({
        title: 'PRO Plan Activated',
        message: 'Your Pro Plan subscription (R49,99/monthly) is active with full unlimited access.',
        type: 'success',
      });
      setToastMsg('🎉 Pro Access Activated! Green mark added to top corner.');
      setTimeout(() => {
        setToastMsg(null);
        onClose();
      }, 1500);
    }, 800);
  };

  const handleDowngrade = () => {
    playClickSound();
    if (confirm('Revert back to Free Plan with feature limits?')) {
      setProUserStatus(false);
      setIsPro(false);
      setToastMsg('Switched back to Free Tier limits.');
      setTimeout(() => setToastMsg(null), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-sm sm:max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden relative">
        {/* Top Decorative Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-neutral-900 via-neutral-800 to-amber-950 text-white flex items-center justify-between border-b border-neutral-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-400/20 text-amber-400 rounded-xl border border-amber-400/30">
              <Zap className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight text-white">Full Access Upgrade</h3>
              <p className="text-[10px] text-amber-300 font-medium">Capitec Bank Transfer • R49,99 / monthly</p>
            </div>
          </div>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reason Banner if limit reached */}
        {reasonText && (
          <div className="bg-amber-500 text-neutral-950 px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b border-amber-600 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span>{reasonText}</span>
          </div>
        )}

        {/* Toast Notification */}
        {toastMsg && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold text-center flex items-center justify-center gap-2 shrink-0 animate-fade-in">
            <Sparkles className="w-4 h-4" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Modal Scrollable Body Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Price Card */}
          <div className="bg-neutral-900 text-white p-4 rounded-2xl shadow-lg border border-neutral-800 text-center relative overflow-hidden">
            <div className="absolute top-2 right-2 bg-amber-400 text-neutral-950 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full tracking-wider">
              Pro Plan
            </div>

            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">
              Pro Access Subscription
            </span>

            <div className="flex items-baseline justify-center gap-1 mt-1">
              <span className="text-3xl font-extrabold text-white tracking-tight">R 49,99</span>
              <span className="text-xs font-semibold text-neutral-400">/ monthly</span>
            </div>

            <p className="text-[11px] text-neutral-300 mt-1">
              Pay via Capitec Bank Transfer • Fast Admin Approval
            </p>
          </div>

          {/* CAPITEC BANK DETAILS CARD */}
          <div className="bg-amber-50/80 border border-amber-200 p-4 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between border-b border-amber-200/80 pb-2">
              <span className="text-xs font-extrabold text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-amber-700" />
                Bank Payment Details
              </span>
              <button
                type="button"
                onClick={handleCopyBankDetails}
                className="text-[10px] font-bold text-amber-900 hover:text-neutral-900 bg-amber-200/80 hover:bg-amber-300 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors"
              >
                {copiedBank ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                <span>{copiedBank ? 'Copied!' : 'Copy Bank Details'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/80">
                <span className="text-[10px] text-neutral-500 font-bold block uppercase">Bank Name</span>
                <span className="font-extrabold text-neutral-900 text-sm">Capitec</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/80">
                <span className="text-[10px] text-neutral-500 font-bold block uppercase">Account Name</span>
                <span className="font-extrabold text-neutral-900 text-sm">Matthews</span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-amber-200/80 col-span-2 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-neutral-500 font-bold block uppercase">Account Number</span>
                  <span className="font-mono font-extrabold text-neutral-900 text-base">1334067366</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-amber-700 font-bold block uppercase">Payment Ref</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    R49,99
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* PROOF OF PAYMENT UPLOAD FORM */}
          <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileUp className="w-4 h-4 text-blue-600" />
                <span>Upload Proof of Payment</span>
              </h4>
              <span className="text-[10px] text-neutral-500 font-semibold">Step 2 of 2</span>
            </div>

            {proofSubmitted ? (
              <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl text-center space-y-2">
                <div className="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h5 className="font-extrabold text-xs text-emerald-950">Proof Document Submitted!</h5>
                <p className="text-[11px] text-emerald-800 leading-snug">
                  Your proof has been sent to admin for review. Check the notification bell icon at the top bar corner for approval alerts!
                </p>
                <button
                  type="button"
                  onClick={() => setProofSubmitted(false)}
                  className="text-[10px] font-bold text-emerald-800 underline hover:text-emerald-950 pt-1"
                >
                  Submit Another Document
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitProof} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-600 mb-1">
                    Depositor Name / Reference
                  </label>
                  <input
                    type="text"
                    value={depositorName}
                    onChange={(e) => setDepositorName(e.target.value)}
                    placeholder="Officer Matthews"
                    className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    required
                  />
                </div>

                {/* File picker drop area */}
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-neutral-300 hover:border-neutral-400 bg-white p-3.5 rounded-xl text-center cursor-pointer transition-colors space-y-1.5"
                  >
                    <Upload className="w-6 h-6 text-neutral-400 mx-auto" />
                    <div className="text-xs font-bold text-neutral-700">
                      {fileNameInput || 'Click to select / drop Proof Document'}
                    </div>
                    <p className="text-[10px] text-neutral-400">Supports JPG, PNG, or PDF receipts</p>
                  </div>
                </div>

                {/* Sample Scan Helper */}
                <button
                  type="button"
                  onClick={handleUseSampleScan}
                  className="text-[10px] font-bold text-blue-600 hover:underline flex items-center justify-center gap-1 w-full text-center py-0.5"
                >
                  <FileText className="w-3 h-3" />
                  <span>Attach Sample Capitec Receipt Scan</span>
                </button>

                {/* Selected File Preview if image */}
                {proofPreviewUrl && (
                  <div className="relative rounded-xl overflow-hidden border border-neutral-300 h-24 bg-neutral-900 flex items-center justify-center">
                    <img src={proofPreviewUrl} alt="Proof preview" className="h-full object-contain" />
                    <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] font-mono px-2 py-0.5 rounded">
                      Document Ready
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingProof}
                  className="w-full py-3 bg-neutral-900 hover:bg-neutral-800 text-white font-extrabold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2"
                >
                  {submittingProof ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting Proof Document...</span>
                    </>
                  ) : (
                    <>
                      <FileUp className="w-4 h-4 text-amber-400" />
                      <span>Submit Proof of Payment for Review</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Quick Demo Instant Activation Option */}
          {!isPro && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleInstantDemoActivate}
                disabled={loading}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center justify-center gap-1 mx-auto"
              >
                <Zap className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
                <span>Instant Demo Approval (Test Green Mark)</span>
              </button>
            </div>
          )}

          {/* Revert option if active */}
          {isPro && (
            <div className="space-y-2 pt-1">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-bold text-center flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>PRO PLAN ACTIVE (R49,99/monthly)</span>
              </div>
              <button
                onClick={handleDowngrade}
                className="w-full py-2 text-neutral-500 hover:text-neutral-800 text-[11px] font-medium text-center"
              >
                Revert to Free Tier
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 border-t border-neutral-100 bg-neutral-50 flex justify-between items-center text-[11px] text-neutral-500 shrink-0">
          <span>Capitec EFT Verification System</span>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="font-bold text-neutral-800 hover:underline"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
