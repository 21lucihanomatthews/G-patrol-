// Audio synthesis helper for click sound effects and alerts
export function isSoundEnabled(): boolean {
  try {
    const saved = localStorage.getItem('patrol_sound_effects_enabled');
    return saved === null ? true : saved === 'true';
  } catch (e) {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem('patrol_sound_effects_enabled', enabled ? 'true' : 'false');
  } catch (e) {
    console.error('Failed to save sound settings', e);
  }
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playClickSound(): void {
  if (!isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Short high-pitched click frequency sweep
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.03);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  } catch (e) {
    // Audio context may be restricted by browser gesture requirements
  }
}

export function playSuccessSound(): void {
  if (!isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playNote = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    playNote(523.25, now, 0.08); // C5
    playNote(659.25, now + 0.09, 0.12); // E5
  } catch (e) {
    // Ignore context restrictions
  }
}

export function playBellChimeSound(): void {
  if (!isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Synthesize two clear metallic bell chime tones (e.g. C6 1046Hz and E6 1318Hz with resonance)
    const ringBell = (freq: number, startTime: number) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2.4, startTime); // Bell overtone

      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.8);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + 0.8);
      osc2.stop(startTime + 0.8);
    };

    // Double chime "ding-ding!"
    ringBell(1046.5, now);
    ringBell(1318.5, now + 0.15);
  } catch (e) {
    // Ignore context restrictions
  }
}

let activeAlarmInterval: any = null;

export function playLoudPatrolAlarmSound(): void {
  if (!isSoundEnabled()) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Siren tone 1: Harsh sawtooth alternating pitch
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.linearRampToValueAtTime(1760, now + 0.15);
    osc1.frequency.linearRampToValueAtTime(880, now + 0.3);
    osc1.frequency.linearRampToValueAtTime(1760, now + 0.45);

    gain1.gain.setValueAtTime(0.7, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.6);

    // Noisy buzzer tone 2: Harsh square wave offset for industrial loud alarm
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.linearRampToValueAtTime(1320, now + 0.2);
    osc2.frequency.linearRampToValueAtTime(440, now + 0.4);

    gain2.gain.setValueAtTime(0.6, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc2.start(now);
    osc2.stop(now + 0.6);
  } catch (e) {
    // Ignore context restrictions
  }
}

export function startLoudPatrolAlarmLoop(): void {
  stopLoudPatrolAlarmLoop();
  playLoudPatrolAlarmSound();
  activeAlarmInterval = setInterval(() => {
    playLoudPatrolAlarmSound();
  }, 700);
}

export function stopLoudPatrolAlarmLoop(): void {
  if (activeAlarmInterval) {
    clearInterval(activeAlarmInterval);
    activeAlarmInterval = null;
  }
}

