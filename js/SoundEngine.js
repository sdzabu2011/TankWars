/* ============================================================
   SoundEngine.js - Web Audio API procedural sound generator
   Creates all game sounds algorithmically (no files needed)
   ============================================================ */

class SoundEngine {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.muted = false;
        this.volume = 0.3;
        this.initialized = false;
    }

    // Must be called on user gesture (click) due to browser policy
    init() {
        if (this.initialized) return;
        try {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.gain.value = this.volume;
            this.masterGain.connect(this.audioCtx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    setVolume(v) {
        this.volume = Utils.clamp(v, 0, 1);
        if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }

    // Play a short noise burst (for shooting)
    playShoot(pitch) {
        if (!this.initialized || this.muted) return;
        let ctx = this.audioCtx;
        let now = ctx.currentTime;

        // White noise buffer
        let bufferSize = ctx.sampleRate * 0.08;
        let buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        let data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3);
        }

        let source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = pitch || 1.0;

        let gain = ctx.createGain();
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        let filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3000 + (pitch || 1) * 1000;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(now);
        source.stop(now + 0.1);
    }

    // Play explosion sound
    playExplosion() {
        if (!this.initialized || this.muted) return;
        let ctx = this.audioCtx;
        let now = ctx.currentTime;

        let bufferSize = ctx.sampleRate * 0.4;
        let buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        let data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        }

        let source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = 0.5;

        let gain = ctx.createGain();
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        let filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(100, now + 0.3);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(now);
        source.stop(now + 0.5);
    }

    // Short metallic ping for wall bounce
    playBounce() {
        if (!this.initialized || this.muted) return;
        let ctx = this.audioCtx;
        let now = ctx.currentTime;

        let osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);

        let gain = ctx.createGain();
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.06);
    }

    // Power-up pickup chime
    playPowerUp() {
        if (!this.initialized || this.muted) return;
        let ctx = this.audioCtx;
        let now = ctx.currentTime;

        let osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.15);

        let gain = ctx.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
    }
}
