/**
 * Web Audio API synthesizer for security alarms and scanner confirmations.
 * Requires zero external MP3 assets so it works reliably offline and inside iframes.
 */

class SecurityAudioController {
  private audioCtx: AudioContext | null = null;
  private alarmTimer: number | null = null;
  private isPlayingAlarm = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /** Plays a short crisp confirmation tone when 1 guest entry is confirmed */
  playConfirmBeep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  /** Plays a low double buzz when entry is rejected or QR is invalid */
  playRejectTone(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.12, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  /** Plays a realistic high-priority security alarm sequence (3 cycles or until stopped) */
  playAlarmBurst(onFinish?: () => void): void {
    this.stopAlarm();
    const ctx = this.ensureContext();
    if (!ctx) {
      onFinish?.();
      return;
    }

    this.isPlayingAlarm = true;
    let pulsesRemaining = 6;

    const emitPulse = () => {
      if (!this.isPlayingAlarm || pulsesRemaining <= 0) {
        this.stopAlarm();
        onFinish?.();
        return;
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      const highTone = pulsesRemaining % 2 === 0;
      osc.frequency.setValueAtTime(highTone ? 920 : 680, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);

      pulsesRemaining -= 1;
      this.alarmTimer = window.setTimeout(emitPulse, 330);
    };

    emitPulse();
  }

  stopAlarm(): void {
    this.isPlayingAlarm = false;
    if (this.alarmTimer !== null) {
      window.clearTimeout(this.alarmTimer);
      this.alarmTimer = null;
    }
  }
}

export const securityAudio = new SecurityAudioController();
