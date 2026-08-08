import React, { useState, useEffect } from 'react';
import { Shift } from '../types';
import { MapPin, Plus, Trash2, Edit2, Check, X, Shield, DollarSign, Lock, Zap } from 'lucide-react';
import { playClickSound, playSuccessSound } from '../lib/audio';
import { canAddShift, FREE_LIMITS, isProUser } from '../lib/subscription';
import { fetchShiftsApi, createShiftApi, updateShiftApi, deleteShiftApi } from '../lib/api';

interface ShiftsViewProps {
  onOpenUpgradeModal?: (reason?: string) => void;
}

const INITIAL_SHIFTS: Shift[] = [
  {
    id: '1',
    day: 'Monday',
    siteName: 'Sandton City Mall - Gate A',
    rate: 120,
    hours: 8,
    salary: 960,
    status: 'In Progress',
  },
  {
    id: '2',
    day: 'Wednesday',
    siteName: 'Rosebank Office Park',
    rate: 150,
    hours: 10,
    salary: 1500,
    status: 'Upcoming',
  },
  {
    id: '3',
    day: 'Friday',
    siteName: 'V&A Waterfront Perimeter',
    rate: 135.50,
    hours: 8,
    salary: 1084,
    status: 'Upcoming',
  },
];

export function ShiftsView({ onOpenUpgradeModal }: ShiftsViewProps) {
  const [shifts, setShifts] = useState<Shift[]>(() => {
    try {
      const saved = localStorage.getItem('patrol_shift_records');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse saved shifts', e);
    }
    return INITIAL_SHIFTS;
  });

  const [isPro, setIsPro] = useState<boolean>(() => isProUser());
  const [showAddModal, setShowAddModal] = useState(false);
  const [day, setDay] = useState('Monday');
  const [siteName, setSiteName] = useState('');
  const [rateInput, setRateInput] = useState<string>('150');
  const [hoursInput, setHoursInput] = useState<string>('8');

  // Inline Rate Edit State
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [editRateVal, setEditRateVal] = useState<string>('');

  useEffect(() => {
    const handleStatusChange = () => {
      setIsPro(isProUser());
    };
    window.addEventListener('subscription_status_changed', handleStatusChange);

    // Fetch initial shifts from Express backend API
    fetchShiftsApi().then((data) => {
      if (data && Array.isArray(data)) {
        setShifts(data);
      }
    });

    return () => {
      window.removeEventListener('subscription_status_changed', handleStatusChange);
    };
  }, []);

  // Persist shifts in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('patrol_shift_records', JSON.stringify(shifts));
    } catch (e) {
      console.error('Failed to store shifts in localStorage', e);
    }
  }, [shifts]);

  const handleAddShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName) return;

    if (!canAddShift(shifts.length)) {
      if (onOpenUpgradeModal) {
        onOpenUpgradeModal(`Trial user limit reached (${FREE_LIMITS.maxShifts} shifts max). Upgrade for R49,99/monthly for unlimited shifts!`);
      }
      setShowAddModal(false);
      return;
    }

    playSuccessSound();
    const numericRate = rateInput === '' ? 0 : parseFloat(rateInput);
    const numericHours = hoursInput === '' ? 0 : parseFloat(hoursInput);
    const calculatedSalary = (isNaN(numericRate) ? 0 : numericRate) * (isNaN(numericHours) ? 0 : numericHours);

    const newShift: Shift = {
      id: Date.now().toString(),
      day,
      siteName,
      rate: isNaN(numericRate) ? 0 : numericRate,
      hours: isNaN(numericHours) ? 0 : numericHours,
      salary: calculatedSalary,
      status: 'Upcoming',
    };

    setShifts([newShift, ...shifts]);
    createShiftApi(newShift);
    setShowAddModal(false);
    setSiteName('');
    setRateInput('150');
    setHoursInput('8');
  };

  const startEditRate = (shift: Shift) => {
    playClickSound();
    setEditingShiftId(shift.id);
    setEditRateVal(shift.rate.toString());
  };

  const saveEditedRate = (shiftId: string) => {
    playClickSound();
    const newRate = parseFloat(editRateVal);
    const validRate = isNaN(newRate) ? 0 : newRate;

    setShifts(
      shifts.map((s) => {
        if (s.id === shiftId) {
          const updated = {
            ...s,
            rate: validRate,
            salary: validRate * s.hours,
          };
          updateShiftApi(shiftId, updated);
          return updated;
        }
        return s;
      })
    );
    setEditingShiftId(null);
  };

  const handleDelete = (id: string) => {
    playClickSound();
    setShifts(shifts.filter((s) => s.id !== id));
    deleteShiftApi(id);
  };

  const totalWeeklySalary = shifts.reduce((acc, curr) => acc + curr.salary, 0);

  return (
    <div className="space-y-3.5 pb-16">
      {/* Header section - compact */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-neutral-900">Shift & Rate Manager</h2>
          <p className="text-[11px] text-neutral-500">Configure patrol shifts, site locations, and custom rates</p>
        </div>
        <button
          onClick={() => {
            playClickSound();
            setShowAddModal(true);
          }}
          className="flex items-center gap-1 bg-neutral-900 text-white px-2.5 py-1 rounded-lg text-xs font-semibold hover:bg-neutral-800 transition-colors shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Shift ({shifts.length}/{isPro ? '∞' : FREE_LIMITS.maxShifts})</span>
        </button>
      </div>

      {/* Summary Header Card - Salary total hidden for trial users */}
      <div className="bg-neutral-900 text-white rounded-xl p-3.5 shadow-xs flex items-center justify-between relative overflow-hidden">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block flex items-center gap-1">
            <span>Estimated Total Shift Salary</span>
            {!isPro && <Lock className="w-3 h-3 text-amber-400" />}
          </span>
          <div className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
            {isPro ? (
              `R ${totalWeeklySalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            ) : (
              <span className="text-amber-400 text-base font-extrabold flex items-center gap-1.5">
                <span>🔒 Hidden (Trial User)</span>
              </span>
            )}
          </div>
          {!isPro && (
            <p className="text-[10px] text-neutral-400 mt-1">
              Trial users cannot see total salary.{' '}
              <button
                onClick={() => onOpenUpgradeModal && onOpenUpgradeModal('Unlock total shift salary calculation with Pro Access!')}
                className="text-amber-400 underline font-bold hover:text-amber-300 inline-flex items-center gap-0.5"
              >
                <span>Upgrade to Pro (R49,99)</span>
                <Zap className="w-2.5 h-2.5 fill-current" />
              </button>
            </p>
          )}
        </div>
        <div className="bg-neutral-800 px-3 py-1.5 rounded-lg border border-neutral-700 text-right shrink-0">
          <span className="text-[10px] text-neutral-400 block font-medium">Active Shifts</span>
          <span className="text-xs font-bold text-emerald-400">{shifts.length} Total</span>
        </div>
      </div>

      {/* Shifts List - Compact Small Row Items */}
      <div className="space-y-2">
        {shifts.map((shift) => (
          <div
            key={shift.id}
            className="bg-white border border-neutral-200/80 rounded-xl p-2.5 shadow-2xs hover:border-neutral-300 transition-all flex items-center justify-between gap-2.5"
          >
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                  {shift.day}
                </span>
                <span
                  className={`text-[9px] font-bold px-2 py-0.2 rounded-full border ${
                    shift.status === 'In Progress'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : shift.status === 'Completed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                  }`}
                >
                  {shift.status}
                </span>
              </div>
              <h3 className="font-semibold text-neutral-900 text-xs flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                <span className="truncate">{shift.siteName}</span>
              </h3>

              {/* Rate & Hours Row - Compact */}
              <div className="text-[11px] text-neutral-600 flex items-center gap-1.5 pt-0.5">
                {editingShiftId === shift.id ? (
                  <div className="flex items-center gap-1 bg-neutral-50 p-0.5 rounded border border-neutral-300">
                    <span className="font-semibold text-[10px]">R</span>
                    <input
                      type="number"
                      step="any"
                      value={editRateVal}
                      onChange={(e) => setEditRateVal(e.target.value)}
                      className="w-16 px-1 py-0.2 bg-white border border-neutral-300 rounded text-[10px] font-medium focus:outline-none"
                      placeholder="Rate"
                      autoFocus
                    />
                    <button
                      onClick={() => saveEditedRate(shift.id)}
                      className="p-0.5 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                      title="Save rate"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setEditingShiftId(null)}
                      className="p-0.5 bg-neutral-200 text-neutral-700 rounded hover:bg-neutral-300"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-neutral-900">
                      R {shift.rate}/hr
                    </span>
                    <button
                      onClick={() => startEditRate(shift)}
                      className="p-0.5 text-neutral-400 hover:text-neutral-900 rounded transition-colors"
                      title="Change rate"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <span>•</span>
                    <span>{shift.hours} hrs</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right">
                <span className="text-[9px] text-neutral-400 block font-bold uppercase tracking-wider">Pay</span>
                <span className="text-sm font-extrabold text-neutral-900">
                  {isPro ? (
                    `R ${shift.salary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  ) : (
                    <span className="text-neutral-400 font-mono text-xs flex items-center justify-end gap-0.5" title="Salary hidden for trial users">
                      <Lock className="w-3 h-3 text-amber-500" />
                      <span>Hidden</span>
                    </span>
                  )}
                </span>
              </div>
              <button
                onClick={() => handleDelete(shift.id)}
                className="p-1 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete Shift"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Shift Modal - Compact Small */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 z-50 animate-fade-in">
          <div className="bg-white rounded-xl max-w-xs w-full p-4 shadow-lg space-y-3 border border-neutral-100">
            <h3 className="text-sm font-bold text-neutral-900">Add Patrol Shift</h3>
            <form onSubmit={handleAddShift} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-0.5">Day of Week</label>
                <select
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-neutral-600 mb-0.5">Site / Location Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Building B Main Gate"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-0.5">
                    Rate (R)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="150"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-0.5">Hours</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="8"
                    value={hoursInput}
                    onChange={(e) => setHoursInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="bg-neutral-50 p-2.5 rounded-lg border border-neutral-200/60 flex items-center justify-between text-xs">
                <span className="text-neutral-600 font-medium">Est. Pay:</span>
                <span className="font-bold text-neutral-900">
                  {isPro ? (
                    `R ${((parseFloat(rateInput) || 0) * (parseFloat(hoursInput) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  ) : (
                    <span className="text-amber-600 font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>Hidden (Trial)</span>
                    </span>
                  )}
                </span>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setShowAddModal(false);
                  }}
                  className="flex-1 py-1.5 border border-neutral-200 text-neutral-700 font-medium rounded-lg text-xs hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-neutral-900 text-white font-medium rounded-lg text-xs hover:bg-neutral-800 transition-colors shadow-2xs"
                >
                  Save Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
