/**
 * Sound Manager with Web Audio Synthesizer + Custom Audio URL Support
 * Works immediately on any browser without requiring external MP3 files!
 */

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.spinAudioElement = null;
    this.wonAudioElement = null;
    this.loseAudioElement = null;
    this.isSpinning = false;
    this.spinInterval = null;
  }

  initContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopSpin();
    }
  }

  configureCustomAudio(spinUrl, wonUrl, loseUrl) {
    if (spinUrl) {
      this.spinAudioElement = new Audio(spinUrl);
      this.spinAudioElement.loop = true;
    }
    if (wonUrl) {
      this.wonAudioElement = new Audio(wonUrl);
    }
    if (loseUrl) {
      this.loseAudioElement = new Audio(loseUrl);
    }
  }

  // --- 1. SPINNING WHEEL CLICKING SOUND ---
  startSpin() {
    if (this.muted) return;
    this.initContext();
    this.isSpinning = true;

    if (this.spinAudioElement) {
      this.spinAudioElement.currentTime = 0;
      this.spinAudioElement.play().catch(() => {});
      return;
    }

    // High quality synthetic wheel ratchet / clicking sound
    let intervalMs = 60;
    const playTick = () => {
      if (!this.isSpinning || !this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400 + Math.random() * 200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.04);

        gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.04);
      } catch (e) {}

      // Gradually slow down ticks as wheel decelerates
      intervalMs = Math.min(320, intervalMs * 1.035);
      if (this.isSpinning) {
        this.spinInterval = setTimeout(playTick, intervalMs);
      }
    };

    playTick();
  }

  stopSpin() {
    this.isSpinning = false;
    if (this.spinInterval) {
      clearTimeout(this.spinInterval);
      this.spinInterval = null;
    }
    if (this.spinAudioElement) {
      this.spinAudioElement.pause();
      this.spinAudioElement.currentTime = 0;
    }
  }

  // --- 2. WIN CELEBRATION FANFARE ---
  playWin() {
    this.stopSpin();
    if (this.muted) return;
    this.initContext();

    if (this.wonAudioElement) {
      this.wonAudioElement.currentTime = 0;
      this.wonAudioElement.play().catch(() => {});
      return;
    }

    if (!this.ctx) return;
    try {
      // Magnificent brass / bell victory arpeggio: C5, E5, G5, C6 chords
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.1);

        const startTime = this.ctx.currentTime + idx * 0.1;
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.3, startTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.2);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 1.2);
      });
    } catch (e) {}
  }

  // --- 3. TRY AGAIN SOUND ---
  playLose() {
    this.stopSpin();
    if (this.muted) return;
    this.initContext();

    if (this.loseAudioElement) {
      this.loseAudioElement.currentTime = 0;
      this.loseAudioElement.play().catch(() => {});
      return;
    }

    if (!this.ctx) return;
    try {
      // Gentle descending two-tone chime (F4 -> D4)
      [349.23, 293.66].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        const startTime = this.ctx.currentTime + idx * 0.22;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.5);
      });
    } catch (e) {}
  }
}

export const sounds = new SoundManager();
