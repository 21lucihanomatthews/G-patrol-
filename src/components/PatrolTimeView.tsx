import React, { useState, useEffect } from 'react';
import { PatrolTime, ClockPoint } from '../types';
import {
  Play,
  Pause,
  RotateCcw,
  Bell,
  BellOff,
  Plus,
  Clock,
  Trash2,
  ShieldCheck,
  Check,
  MapPin,
  XCircle,
  PlusCircle,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Megaphone,
  BadgeAlert,
  ListChecks,
} from 'lucide-react';
import {
  playClickSound,
  playSuccessSound,
  startLoudPatrolAlarmLoop,
  stopLoudPatrolAlarmLoop,
} from '../lib/audio';
import { canAddPatrol, FREE_LIMITS } from '../lib/subscription';
import { fetchPatrolsApi, createPatrolApi, updatePatrolApi, deletePatrolApi } from '../lib/api';

interface PatrolTimeViewProps {
  onOpenUpgradeModal?: (reason?: string) => void;
}

const INITIAL_PATROL_TIMES: PatrolTime[] = [
  {
    id: 'p-1',
    time: '08:00 AM',
    title: 'Morning Perimeter Check',
    location: 'Gate A & Fencing',
    alarmEnabled: true,
    alarmTime: '08:00',
    completed: true,
    failed: false,
    clockPoints: [
      { id: 'cp-101', name: 'Gate A Biometric Scanner', completed: true, completedAt: '08:05 AM' },
      { id: 'cp-102', name: 'North Fence Sensor 04', completed: true, completedAt: '08:12 AM' },
      { id: 'cp-103', name: 'East Boundary Gate Lock', completed: true, completedAt: '08:18 AM' },
    ],
  },
  {
    id: 'p-2',
    time: '11:30 AM',
    title: 'Midday Server Room Scan',
    location: 'Building B - 2nd Floor',
    alarmEnabled: true,
    alarmTime: '11:30',
    completed: false,
    failed: true, // Marked failed in red
    notes: 'Guard uncontactable during scan window',
    clockPoints: [
      { id: 'cp-201', name: 'Server Hall Keycard Terminal', completed: true, completedAt: '11:32 AM' },
      { id: 'cp-202', name: 'Main Power Distribution Unit', completed: false, failed: true },
      { id: 'cp-203', name: 'HVAC Cooling Node B', completed: false, failed: true },
    ],
  },
  {
    id: 'p-3',
    time: '02:00 PM',
    title: 'Loading Dock & Bay Audit',
    location: 'South Dock Entrance',
    alarmEnabled: false,
    alarmTime: '14:00',
    completed: false,
    failed: false,
    clockPoints: [
      { id: 'cp-301', name: 'Bay 1 Cargo Gate Barricade', completed: false },
      { id: 'cp-302', name: 'Forklift Key Control Box', completed: false },
      { id: 'cp-303', name: 'Hazardous Material Vault Lock', completed: false },
    ],
  },
  {
    id: 'p-4',
    time: '05:30 PM',
    title: 'Evening Lockup & Patrol',
    location: 'Main Complex Exit',
    alarmEnabled: true,
    alarmTime: '17:30',
    completed: false,
    failed: false,
    clockPoints: [
      { id: 'cp-401', name: 'Main Lobby Turnstiles', completed: false },
      { id: 'cp-402', name: 'Executive Suite Security Door', completed: false },
    ],
  },
];

export function PatrolTimeView({ onOpenUpgradeModal }: PatrolTimeViewProps) {
  const [patrolTimes, setPatrolTimes] = useState<PatrolTime[]>(() => {
    try {
      const saved = localStorage.getItem('patrol_time_schedules');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse patrol schedules', e);
    }
    return INITIAL_PATROL_TIMES;
  });

  // Timer & Countdown mode
  const [mode, setMode] = useState<'timer' | 'stopwatch'>('stopwatch');
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [countdownSeconds, setCountdownSeconds] = useState(900); // Default 15 minutes
  const [customMinutes, setCustomMinutes] = useState('15');
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Alarm modal state
  const [activeAlarmTitle, setActiveAlarmTitle] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Expanded card state for clock points
  const [expandedPatrolIds, setExpandedPatrolIds] = useState<Record<string, boolean>>({
    'p-1': true,
    'p-2': true,
  });

  // Inline clock point input state per patrol
  const [newClockPointTexts, setNewClockPointTexts] = useState<Record<string, string>>({});

  // Base user salary state
  const [baseSalary] = useState<number>(8500);

  // Form states
  const [newTime, setNewTime] = useState('09:00 AM');
  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newAlarmEnabled, setNewAlarmEnabled] = useState(true);

  // Persist patrol times
  useEffect(() => {
    try {
      localStorage.setItem('patrol_time_schedules', JSON.stringify(patrolTimes));
    } catch (e) {
      console.error('Failed to save patrol times to localStorage', e);
    }
  }, [patrolTimes]);

  // Sync with Express backend API
  useEffect(() => {
    fetchPatrolsApi().then((data) => {
      if (data && Array.isArray(data)) {
        setPatrolTimes(data);
      }
    });
  }, []);

  // Clean up alarm sound loop on unmount
  useEffect(() => {
    return () => {
      stopLoudPatrolAlarmLoop();
    };
  }, []);

  // Timer Effect
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        if (mode === 'stopwatch') {
          setStopwatchSeconds((s) => s + 1);
        } else {
          setCountdownSeconds((c) => {
            if (c <= 1) {
              setIsTimerRunning(false);
              startLoudPatrolAlarmLoop();
              setActiveAlarmTitle('🚨 TIME TO PATROL! ROUND TIMER EXPIRED');
              return 0;
            }
            return c - 1;
          });
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, mode]);

  const formatSeconds = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleAlarm = (id: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => (p.id === id ? { ...p, alarmEnabled: !p.alarmEnabled } : p))
    );
  };

  const togglePatrolComplete = (id: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === id) {
          const nextCompleted = !p.completed;
          const updatedPoints = (p.clockPoints || []).map((cp) => ({
            ...cp,
            completed: nextCompleted,
            failed: nextCompleted ? false : cp.failed,
            completedAt: nextCompleted ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
          }));
          return {
            ...p,
            completed: nextCompleted,
            failed: nextCompleted ? false : p.failed,
            clockPoints: updatedPoints,
          };
        }
        return p;
      })
    );
  };

  const togglePatrolFailed = (id: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === id) {
          const nextFailed = !p.failed;
          const updatedPoints = (p.clockPoints || []).map((cp) => ({
            ...cp,
            completed: nextFailed ? false : cp.completed,
            failed: nextFailed ? (!cp.completed ? true : cp.failed) : false,
          }));
          return {
            ...p,
            failed: nextFailed,
            completed: nextFailed ? false : p.completed,
            clockPoints: updatedPoints,
          };
        }
        return p;
      })
    );
  };

  const handleDelete = (id: string) => {
    playClickSound();
    setPatrolTimes(patrolTimes.filter((p) => p.id !== id));
    deletePatrolApi(id);
  };

  // Clock Point Operations
  const handleAddClockPoint = (patrolId: string) => {
    const text = (newClockPointTexts[patrolId] || '').trim();
    if (!text) return;

    playSuccessSound();
    const newCp: ClockPoint = {
      id: `cp-${Date.now()}`,
      name: text,
      completed: false,
      failed: false,
    };

    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === patrolId) {
          const existing = p.clockPoints || [];
          return {
            ...p,
            clockPoints: [...existing, newCp],
          };
        }
        return p;
      })
    );

    setNewClockPointTexts({ ...newClockPointTexts, [patrolId]: '' });
  };

  const handleToggleClockPoint = (patrolId: string, cpId: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === patrolId) {
          const updatedPoints = (p.clockPoints || []).map((cp) => {
            if (cp.id === cpId) {
              const isComp = !cp.completed;
              return {
                ...cp,
                completed: isComp,
                failed: isComp ? false : cp.failed,
                completedAt: isComp ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
              };
            }
            return cp;
          });

          const allDone = updatedPoints.length > 0 && updatedPoints.every((cp) => cp.completed);

          return {
            ...p,
            clockPoints: updatedPoints,
            completed: allDone ? true : p.completed,
            failed: allDone ? false : p.failed,
          };
        }
        return p;
      })
    );
  };

  const handleFailClockPoint = (patrolId: string, cpId: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === patrolId) {
          const updatedPoints = (p.clockPoints || []).map((cp) => {
            if (cp.id === cpId) {
              const isFailed = !cp.failed;
              return {
                ...cp,
                failed: isFailed,
                completed: isFailed ? false : cp.completed,
              };
            }
            return cp;
          });

          return {
            ...p,
            clockPoints: updatedPoints,
            failed: updatedPoints.some((cp) => cp.failed),
            completed: false,
          };
        }
        return p;
      })
    );
  };

  const handleDeleteClockPoint = (patrolId: string, cpId: string) => {
    playClickSound();
    setPatrolTimes(
      patrolTimes.map((p) => {
        if (p.id === patrolId) {
          return {
            ...p,
            clockPoints: (p.clockPoints || []).filter((cp) => cp.id !== cpId),
          };
        }
        return p;
      })
    );
  };

  const handleAddPatrolTime = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;

    if (!canAddPatrol(patrolTimes.length)) {
      if (onOpenUpgradeModal) {
        onOpenUpgradeModal(`Trial user limit reached (${FREE_LIMITS.maxPatrols} patrol times max). Upgrade for R49,99/monthly for unlimited alarms!`);
      }
      setShowAddModal(false);
      return;
    }

    playSuccessSound();
    const entry: PatrolTime = {
      id: Date.now().toString(),
      time: newTime,
      title: newTitle,
      location: newLocation || 'General Site Zone',
      alarmEnabled: newAlarmEnabled,
      completed: false,
      failed: false,
      clockPoints: [
        { id: `cp-${Date.now()}-1`, name: `${newTitle} Checkpoint 1`, completed: false },
      ],
    };

    setPatrolTimes([...patrolTimes, entry]);
    createPatrolApi(entry);
    setExpandedPatrolIds({ ...expandedPatrolIds, [entry.id]: true });
    setShowAddModal(false);
    setNewTitle('');
    setNewLocation('');
  };

  const triggerTestAlarm = (title: string) => {
    startLoudPatrolAlarmLoop();
    setActiveAlarmTitle(`🚨 PATROL TIME ALERT: ${title}`);
  };

  // Calculate total failed / missed clock points
  let totalFailedClockPoints = 0;
  patrolTimes.forEach((p) => {
    if (p.clockPoints && p.clockPoints.length > 0) {
      p.clockPoints.forEach((cp) => {
        if (cp.failed || (p.failed && !cp.completed)) {
          totalFailedClockPoints += 1;
        }
      });
    } else if (p.failed) {
      totalFailedClockPoints += 1;
    }
  });

  const penaltyDeduction = totalFailedClockPoints * 50; // R50 per clock point
  const netSalary = Math.max(0, baseSalary - penaltyDeduction);

  return (
    <div className="space-y-3.5 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Patrol Times & Clock Points</span>
          </h2>
          <p className="text-[10px] text-neutral-500">
            Set alarms, tick off clock points, and track payroll penalties
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1 bg-neutral-900 text-white px-2 py-1 rounded-lg text-[11px] font-bold hover:bg-neutral-800 transition-colors shadow-xs"
        >
          <Plus className="w-3 h-3" />
          <span>Add Patrol</span>
        </button>
      </div>

      {/* R50 SALARY DEDUCTION BREAKDOWN CARD */}
      <div className={`p-3 rounded-xl border transition-all ${
        totalFailedClockPoints > 0
          ? 'bg-red-50/90 border-red-300 shadow-sm'
          : 'bg-emerald-50/80 border-emerald-200'
      }`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg shrink-0 ${
              totalFailedClockPoints > 0 ? 'bg-red-100 text-red-600 border border-red-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
            }`}>
              <DollarSign className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h3 className={`text-[11px] font-extrabold uppercase tracking-wide ${
                totalFailedClockPoints > 0 ? 'text-red-900' : 'text-emerald-900'
              }`}>
                Clock Point Salary Impact
              </h3>
              <p className={`text-[10px] font-medium ${
                totalFailedClockPoints > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}>
                Rule: 1 Missed Clock Point = <span className="font-extrabold">R50 Salary Deduction</span>
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className={`text-base font-black font-mono block ${
              totalFailedClockPoints > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}>
              -R{penaltyDeduction}.00
            </span>
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">Total Deducted</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 mt-2.5 pt-2 border-t border-neutral-200/60 text-center">
          <div className="bg-white/80 p-1.5 rounded-lg border border-neutral-200">
            <span className="text-[9px] font-bold text-neutral-500 uppercase block">Failed Points</span>
            <span className={`text-xs font-black font-mono ${totalFailedClockPoints > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {totalFailedClockPoints}
            </span>
          </div>

          <div className="bg-white/80 p-1.5 rounded-lg border border-neutral-200">
            <span className="text-[9px] font-bold text-neutral-500 uppercase block">Base Salary</span>
            <span className="text-xs font-black font-mono text-neutral-800">
              R{baseSalary}.00
            </span>
          </div>

          <div className="bg-white/80 p-1.5 rounded-lg border border-neutral-200">
            <span className="text-[9px] font-bold text-neutral-500 uppercase block">Net Earnings</span>
            <span className="text-xs font-black font-mono text-neutral-900">
              R{netSalary}.00
            </span>
          </div>
        </div>
      </div>

      {/* Timer & Stopwatch Card with Loud Siren Button */}
      <div className="bg-neutral-900 text-white rounded-xl p-3 shadow-lg relative overflow-hidden">
        <div className="absolute right-2 top-2 text-neutral-800 pointer-events-none">
          <ShieldCheck className="w-16 h-16 opacity-15" />
        </div>

        <div className="relative z-10 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex bg-neutral-800 p-0.5 rounded-lg gap-1 border border-neutral-700">
              <button
                onClick={() => {
                  setMode('stopwatch');
                  setIsTimerRunning(false);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                  mode === 'stopwatch' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Stopwatch
              </button>
              <button
                onClick={() => {
                  setMode('timer');
                  setIsTimerRunning(false);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors ${
                  mode === 'timer' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Countdown
              </button>
            </div>

            <button
              onClick={() => triggerTestAlarm('LOUD SIREN TEST')}
              className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 px-2 py-0.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1 border border-amber-500/40 transition-colors"
              title="Test Loud Alarm Siren"
            >
              <Megaphone className="w-3 h-3 text-amber-400 animate-bounce" />
              <span>Test Siren</span>
            </button>
          </div>

          <div className="text-2xl font-mono font-black tracking-tight text-white flex items-center justify-between">
            <span>{mode === 'stopwatch' ? formatSeconds(stopwatchSeconds) : formatSeconds(countdownSeconds)}</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                isTimerRunning
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isTimerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'}`} />
              {isTimerRunning ? 'Active' : 'Paused'}
            </span>
          </div>

          {/* Preset Buttons for Countdown */}
          {mode === 'timer' && (
            <div className="flex items-center gap-1 overflow-x-auto">
              {[5, 10, 15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => {
                    setCustomMinutes(mins.toString());
                    setCountdownSeconds(mins * 60);
                    setIsTimerRunning(false);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border transition-colors ${
                    countdownSeconds === mins * 60
                      ? 'bg-amber-500 text-neutral-950 border-amber-400 shadow-xs'
                      : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg font-extrabold text-[11px] transition-all shadow-sm ${
                isTimerRunning
                  ? 'bg-amber-500 text-neutral-950 hover:bg-amber-400'
                  : 'bg-emerald-500 text-neutral-950 hover:bg-emerald-400'
              }`}
            >
              {isTimerRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isTimerRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              onClick={() => {
                setIsTimerRunning(false);
                if (mode === 'stopwatch') {
                  setStopwatchSeconds(0);
                } else {
                  setCountdownSeconds(parseInt(customMinutes, 10) * 60 || 900);
                }
              }}
              className="p-1.5 bg-neutral-800 text-neutral-300 hover:bg-neutral-700 rounded-lg transition-colors border border-neutral-700"
              title="Reset Timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Patrol Times & Clock Points Schedule List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-neutral-900 text-xs tracking-wider uppercase flex items-center gap-1.5">
            <ListChecks className="w-4 h-4 text-neutral-700" />
            <span>Patrol Rounds & Checkpoints ({patrolTimes.filter((p) => p.completed).length}/{patrolTimes.length} Completed)</span>
          </h3>
          <span className="text-[10px] text-neutral-500 font-mono">Red = Failed (-R50)</span>
        </div>

        <div className="space-y-2.5">
          {patrolTimes.map((item) => {
            const isExpanded = !!expandedPatrolIds[item.id];
            const clockPoints = item.clockPoints || [];
            const completedCpCount = clockPoints.filter((cp) => cp.completed).length;
            const failedCpCount = clockPoints.filter((cp) => cp.failed || (item.failed && !cp.completed)).length;

            return (
              <div
                key={item.id}
                className={`rounded-xl border transition-all overflow-hidden ${
                  item.failed
                    ? 'bg-red-50/90 border-red-300 shadow-sm ring-1 ring-red-300'
                    : item.completed
                    ? 'bg-emerald-50/60 border-emerald-200 opacity-90'
                    : 'bg-white border-neutral-200 shadow-2xs hover:border-neutral-300'
                }`}
              >
                {/* Main Patrol Header Row */}
                <div className="p-2.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* Check / Fail status badges */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => togglePatrolComplete(item.id)}
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-all ${
                          item.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                            : 'border-neutral-300 bg-white hover:border-emerald-500 hover:text-emerald-600'
                        }`}
                        title={item.completed ? 'Mark pending' : 'Mark Completed'}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </button>

                      <button
                        onClick={() => togglePatrolFailed(item.id)}
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-all ${
                          item.failed
                            ? 'bg-red-600 border-red-600 text-white shadow-xs'
                            : 'border-neutral-300 bg-white hover:border-red-500 hover:text-red-600'
                        }`}
                        title={item.failed ? 'Clear Fail' : 'Mark Failed / Missed'}
                      >
                        <XCircle className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono font-bold text-neutral-900 px-1.5 py-0.5 bg-neutral-100 rounded border border-neutral-200">
                          {item.time}
                        </span>

                        {item.failed && (
                          <span className="text-[9px] font-extrabold text-white bg-red-600 px-1.5 py-0.5 rounded border border-red-700 uppercase tracking-wide flex items-center gap-1 shadow-2xs">
                            <BadgeAlert className="w-2.5 h-2.5" />
                            <span>FAILED (-R50)</span>
                          </span>
                        )}

                        {item.completed && !item.failed && (
                          <span className="text-[9px] font-extrabold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300 uppercase tracking-wide">
                            COMPLETED
                          </span>
                        )}

                        {item.alarmEnabled && !item.failed && (
                          <span className="text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">
                            Alarm On
                          </span>
                        )}
                      </div>

                      <h4
                        className={`font-extrabold text-xs mt-0.5 truncate ${
                          item.failed ? 'text-red-900' : item.completed ? 'text-neutral-600 line-through' : 'text-neutral-900'
                        }`}
                      >
                        {item.title}
                      </h4>

                      <div className="flex items-center gap-2.5 text-[10px] mt-0.5 text-neutral-500">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                          <span>{item.location}</span>
                        </span>
                        <span className="font-mono text-[9px] font-bold text-neutral-700">
                          {completedCpCount}/{clockPoints.length} Done
                          {failedCpCount > 0 && <span className="text-red-600 ml-1">({failedCpCount} Missed)</span>}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Accordion Toggle */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => triggerTestAlarm(item.title)}
                      className="p-1 text-neutral-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                      title="Trigger Loud Patrol Alarm"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => toggleAlarm(item.id)}
                      className={`p-1 rounded-lg transition-colors ${
                        item.alarmEnabled
                          ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                          : 'bg-neutral-100 text-neutral-400 hover:bg-neutral-200'
                      }`}
                      title={item.alarmEnabled ? 'Disable Alarm' : 'Enable Alarm'}
                    >
                      {item.alarmEnabled ? <Bell className="w-3.5 h-3.5 fill-amber-600" /> : <BellOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() =>
                        setExpandedPatrolIds({
                          ...expandedPatrolIds,
                          [item.id]: !isExpanded,
                        })
                      }
                      className="p-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors"
                      title={isExpanded ? 'Collapse Clock Points' : 'Expand Clock Points'}
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Patrol"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Clock Points Sub-Section */}
                {isExpanded && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-neutral-200/60 bg-neutral-900/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600 flex items-center gap-1">
                        <span>Manual Clock Points (R50 per point)</span>
                      </span>
                      <span className="text-[9px] text-neutral-500">Tick off when scanned / verified</span>
                    </div>

                    {/* Clock Points Item List */}
                    <div className="space-y-1.5">
                      {clockPoints.length === 0 ? (
                        <p className="text-[11px] text-neutral-400 italic py-1">No clock points added yet. Add one below.</p>
                      ) : (
                        clockPoints.map((cp) => {
                          const isCpFailed = cp.failed || (item.failed && !cp.completed);

                          return (
                            <div
                              key={cp.id}
                              className={`p-2 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                                isCpFailed
                                  ? 'bg-red-100/90 border-red-300 text-red-900 shadow-2xs'
                                  : cp.completed
                                  ? 'bg-emerald-100/70 border-emerald-300 text-emerald-900'
                                  : 'bg-white border-neutral-200 text-neutral-800'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {/* Tick off clock point button */}
                                <button
                                  onClick={() => handleToggleClockPoint(item.id, cp.id)}
                                  className={`w-5 h-5 rounded-lg flex items-center justify-center border shrink-0 transition-all ${
                                    cp.completed
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-neutral-300 bg-white hover:border-emerald-500'
                                  }`}
                                  title={cp.completed ? 'Mark pending' : 'Tick off clock point'}
                                >
                                  {cp.completed && <Check className="w-3 h-3 stroke-[3]" />}
                                </button>

                                {/* Fail clock point button */}
                                <button
                                  onClick={() => handleFailClockPoint(item.id, cp.id)}
                                  className={`w-5 h-5 rounded-lg flex items-center justify-center border shrink-0 transition-all ${
                                    isCpFailed
                                      ? 'bg-red-600 border-red-600 text-white'
                                      : 'border-neutral-300 bg-white hover:border-red-500 text-neutral-400 hover:text-red-600'
                                  }`}
                                  title={isCpFailed ? 'Clear Fail' : 'Mark Missed (-R50)'}
                                >
                                  <XCircle className="w-3 h-3 stroke-[2.5]" />
                                </button>

                                <span
                                  className={`text-xs font-semibold truncate ${
                                    isCpFailed
                                      ? 'text-red-700 font-bold line-through decoration-red-500'
                                      : cp.completed
                                      ? 'text-emerald-800 font-bold'
                                      : 'text-neutral-800'
                                  }`}
                                >
                                  {cp.name}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {isCpFailed && (
                                  <span className="text-[9px] font-extrabold text-white bg-red-600 px-1.5 py-0.5 rounded border border-red-700">
                                    MISSED (-R50)
                                  </span>
                                )}

                                {cp.completed && cp.completedAt && (
                                  <span className="text-[9px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                                    ✓ {cp.completedAt}
                                  </span>
                                )}

                                <button
                                  onClick={() => handleDeleteClockPoint(item.id, cp.id)}
                                  className="text-neutral-400 hover:text-red-600 p-0.5"
                                  title="Delete Clock Point"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Manual Add Clock Point Input Row */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        placeholder="Add clock point (e.g. North Exit Scanner)..."
                        value={newClockPointTexts[item.id] || ''}
                        onChange={(e) =>
                          setNewClockPointTexts({
                            ...newClockPointTexts,
                            [item.id]: e.target.value,
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddClockPoint(item.id);
                          }
                        }}
                        className="flex-1 px-2.5 py-1.5 bg-white border border-neutral-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddClockPoint(item.id)}
                        className="bg-neutral-900 hover:bg-neutral-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors shrink-0 shadow-2xs"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Add Point</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Patrol Time Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 shadow-2xl space-y-3 border border-neutral-200">
            <div className="flex items-center justify-between border-b pb-2 border-neutral-100">
              <h3 className="text-sm font-extrabold text-neutral-900">Add New Patrol Schedule</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 rounded-lg"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPatrolTime} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-0.5">Scheduled Time</label>
                <input
                  type="text"
                  required
                  placeholder="09:30 AM"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-0.5">Patrol Title / Round</label>
                <input
                  type="text"
                  required
                  placeholder="Guard Inspection & Door Scan"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 mb-0.5">Location Zone</label>
                <input
                  type="text"
                  placeholder="North Gate & Perimeter"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="flex items-center justify-between bg-neutral-50 p-2.5 rounded-xl border border-neutral-200">
                <span className="text-[11px] font-bold text-neutral-800">Enable Loud Patrol Alarm</span>
                <input
                  type="checkbox"
                  checked={newAlarmEnabled}
                  onChange={(e) => setNewAlarmEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-neutral-900"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 border border-neutral-200 text-neutral-700 font-bold rounded-xl text-xs hover:bg-neutral-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-neutral-900 text-white font-extrabold rounded-xl text-xs hover:bg-neutral-800 transition-colors shadow-xs"
                >
                  Save Patrol
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOUD NOISY SIREN ALARM MODAL */}
      {activeAlarmTitle && (
        <div className="fixed inset-0 bg-red-950/90 backdrop-blur-md flex items-center justify-center p-3 z-50 animate-pulse">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 text-center space-y-4 shadow-2xl border-4 border-red-600 ring-4 ring-red-400">
            <div className="w-16 h-16 bg-red-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg animate-bounce border-2 border-white">
              <Megaphone className="w-8 h-8" />
            </div>

            <div>
              <span className="bg-red-100 text-red-800 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border border-red-200 inline-block mb-1">
                🚨 LOUD PATROL ALARM SIREN
              </span>
              <h3 className="text-lg font-black text-neutral-900 leading-snug">{activeAlarmTitle}</h3>
              <p className="text-xs text-neutral-600 font-medium mt-1">
                Acknowledge and perform clock points. Each missed clock point deducts <span className="font-extrabold text-red-600">R50</span> from salary.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => {
                  stopLoudPatrolAlarmLoop();
                  setTimeout(() => {
                    startLoudPatrolAlarmLoop();
                  }, 300000); // Snooze for 5 minutes
                  setActiveAlarmTitle(null);
                }}
                className="flex-1 py-2.5 bg-neutral-100 text-neutral-800 font-bold rounded-xl text-xs hover:bg-neutral-200 transition-colors border border-neutral-200"
              >
                Snooze 5m
              </button>

              <button
                onClick={() => {
                  stopLoudPatrolAlarmLoop();
                  setActiveAlarmTitle(null);
                }}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-black rounded-xl text-xs transition-colors shadow-lg uppercase tracking-wide border border-red-700"
              >
                ACKNOWLEDGE SIREN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
