// Canyon Courier — all sound is synthesized with WebAudio: an engine drone
// that follows the throttle, wind noise that follows speed, and short chimes
// and thuds. No audio files, nothing fetched, and M mutes it all.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.windGain = null;
    this.started = false;
  }

  // Call from the first key or click: browsers only allow audio after a
  // gesture, so nothing is built before one.
  ensure() {
    if (this.ctx || this.started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.started = true;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // Engine: two detuned saws through a low-pass, pitched by throttle.
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 72;
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'sawtooth';
      this.engineOsc2.frequency.value = 73.5;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(lp);
      this.engineOsc2.connect(lp);
      lp.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      this.engineOsc2.start();
      // Wind: looped noise through a band-pass, loud with speed.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 700;
      bp.Q.value = 0.6;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      noise.connect(bp);
      bp.connect(this.windGain);
      this.windGain.connect(this.master);
      noise.start();
    } catch (e) {
      this.ctx = null;
    }
  }

  // Called every frame while flying: drone pitch and wind follow the plane.
  update(throttle, speed, flying) {
    if (!this.ctx) return;
    try {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime;
      const f = 62 + throttle * 66 + speed * 0.05;
      this.engineOsc.frequency.setTargetAtTime(f, t, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(f * 1.015, t, 0.08);
      this.engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.075 : 0, t, 0.1);
      this.windGain.gain.setTargetAtTime(flying ? Math.min(0.12, speed * 0.00035) : 0, t, 0.15);
    } catch (e) {
      // Sound never breaks the game.
    }
  }

  tone(freq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch (e) {
      // Sound never breaks the game.
    }
  }

  chime() {
    this.tone(880, 0.35, 'sine', 0.22);
    this.tone(1318, 0.5, 'sine', 0.16, 0.09);
  }

  graze() {
    this.tone(220, 0.18, 'square', 0.14);
    this.tone(165, 0.25, 'square', 0.1, 0.05);
  }

  thud() {
    this.tone(90, 0.3, 'sine', 0.3);
    this.tone(60, 0.4, 'sine', 0.22, 0.05);
  }

  crash() {
    this.tone(70, 0.7, 'sawtooth', 0.25);
    this.tone(45, 0.9, 'sine', 0.3, 0.08);
    this.tone(140, 0.4, 'square', 0.12, 0.02);
  }

  click() {
    this.tone(660, 0.08, 'sine', 0.12);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }
}
