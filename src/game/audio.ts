/**
 * Procedural Web Audio Engine for Maze Dash 3D
 * Generates dynamic arcade BGM (melody, bassline, synth percussion)
 * and rich retro-modern sound effects with zero external audio assets.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isMuted: boolean = false;
  private isPlayingBgm: boolean = false;
  private bgmIntervalId: number | null = null;
  private currentStep: number = 0;
  private tempo: number = 132; // BPM
  private isTense: boolean = false;
  private masterVolume: number = 0.85;
  private sfxVolume: number = 0.70;

  // Audio file buffer cache & fetch tracking
  private attemptedAudioFiles: Map<string, AudioBuffer | null> = new Map();
  private pendingAudioFetches: Map<string, Promise<AudioBuffer | null>> = new Map();

  constructor() {
    // Read persisted mute preference
    try {
      const storedMute = localStorage.getItem('maze_runner_muted');
      if (storedMute !== null) {
        this.isMuted = storedMute === 'true';
      }
      const storedVol = localStorage.getItem('maze_runner_volume');
      if (storedVol !== null) {
        const parsed = parseFloat(storedVol);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          this.masterVolume = parsed;
        }
      }
    } catch {
      // Ignore storage errors in sandboxed contexts
    }
  }

  /**
   * Resumes or starts the AudioContext upon user gesture (Play click, tap, keydown)
   * to guarantee browser autoplay compliance across mobile & desktop.
   */
  public async resumeAudioContext(): Promise<void> {
    this.initContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.error('[SoundEngine] Failed to resume AudioContext:', err);
      }
    }
  }

  public initContext() {
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) {
        console.warn('[SoundEngine] Web Audio API is not supported in this browser.');
        return;
      }
      this.ctx = new AudioCtxClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Attempts to load an audio file from a URL.
   * If the file is missing, 404s, or fails to decode, logs a console error for debugging
   * and caches null so subsequent requests immediately use the procedural fallback.
   */
  public async loadAudioFile(url: string): Promise<AudioBuffer | null> {
    if (this.attemptedAudioFiles.has(url)) {
      return this.attemptedAudioFiles.get(url)!;
    }

    if (this.pendingAudioFetches.has(url)) {
      return this.pendingAudioFetches.get(url)!;
    }

    this.initContext();
    if (!this.ctx) {
      console.error(`[SoundEngine] Cannot load audio file "${url}": AudioContext is unavailable.`);
      return null;
    }

    const fetchPromise = (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} (${response.statusText || 'Not Found'})`);
        }
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.ctx!.decodeAudioData(arrayBuffer);
        this.attemptedAudioFiles.set(url, audioBuffer);
        return audioBuffer;
      } catch (err) {
        console.error(
          `[SoundEngine] Audio file "${url}" failed to load or decode. Providing reliable procedural Web Audio fallback:`,
          err
        );
        this.attemptedAudioFiles.set(url, null);
        return null;
      } finally {
        this.pendingAudioFetches.delete(url);
      }
    })();

    this.pendingAudioFetches.set(url, fetchPromise);
    return fetchPromise;
  }

  /**
   * Plays a decoded audio buffer through the sfx gain chain.
   */
  private playBuffer(buffer: AudioBuffer, vol: number = 0.45) {
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    try {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      source.connect(gain);
      gain.connect(this.sfxGain);
      source.start();
    } catch (err) {
      console.error('[SoundEngine] Error playing audio buffer:', err);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    try {
      localStorage.setItem('maze_runner_muted', String(muted));
    } catch {
      // Ignore
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    try {
      localStorage.setItem('maze_runner_volume', String(this.masterVolume));
    } catch {
      // Ignore
    }
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    const nextMuted = !this.isMuted;
    this.setMuted(nextMuted);
    if (!nextMuted) {
      this.playClick();
    }
    return this.isMuted;
  }

  public setTension(isTense: boolean) {
    this.isTense = isTense;
  }

  // --- PROCEDURAL BACKGROUND MUSIC (Arcade Chiptune / Joyful Platformer Style) ---

  public startBGM() {
    this.initContext();
    if (this.isPlayingBgm) return;
    this.isPlayingBgm = true;

    // Frequencies for Joyful C Major / A Minor pentatonic & chromatic flavor
    // Notes: C4, D4, E4, G4, A4, B4, C5, D5, E5, G5
    const melodyScale = [261.63, 293.66, 329.63, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 783.99];
    const bassScale = [130.81, 146.83, 164.81, 174.61, 196.00, 220.00]; // C3, D3, E3, F3, G3, A3

    // 16-step upbeat arcade pattern loops
    const leadPattern = [
      0, 2, 3, 6,  4, 3, 2, 0,
      3, 4, 6, 7,  8, 6, 4, 3,
      2, 4, 6, 8,  7, 6, 4, 2,
      3, 2, 0, 3,  6, 7, 6, -1
    ];

    const bassPattern = [
      0, -1, 0, -1,  4, -1, 4, -1,
      5, -1, 5, -1,  3, -1, 4, -1,
      0, -1, 0, -1,  4, -1, 4, -1,
      5, -1, 5, -1,  4, -1, 3, -1
    ];

    const stepInterval = (60 / this.tempo / 4) * 1000; // 16th notes
    this.currentStep = 0;

    this.bgmIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.isPlayingBgm || !this.musicGain) return;
      const t = this.ctx.currentTime;
      const step = this.currentStep % leadPattern.length;

      // 1. Bassline synth
      const bassNote = bassPattern[step];
      if (bassNote >= 0) {
        const bassFreq = bassScale[bassNote % bassScale.length] * (this.isTense ? 1.05 : 1.0);
        this.playTone(bassFreq, 0.14, 'triangle', 0.22, this.musicGain, t, 0.01, 0.1);
      }

      // 2. Lead melody synth (bouncy arcade square wave with soft filter)
      const leadNote = leadPattern[step];
      if (leadNote >= 0) {
        const leadFreq = melodyScale[leadNote % melodyScale.length] * (this.isTense ? 1.12 : 1.0);
        this.playTone(leadFreq, 0.12, 'square', 0.15, this.musicGain, t, 0.02, 0.08, true);
      }

      // 3. Arcade Hi-hat / Percussion (step % 2 === 0: soft tick, step % 4 === 2: arcade snare)
      if (step % 4 === 2 || (this.isTense && step % 2 === 1)) {
        this.playNoise(0.04, 0.08, this.musicGain, t, 4000);
      } else if (step % 2 === 0) {
        this.playNoise(0.02, 0.04, this.musicGain, t, 8000);
      }

      // 4. Kick drum on 1 and 3 beats
      if (step % 8 === 0) {
        this.playKick(t, this.musicGain);
      }

      this.currentStep++;
    }, stepInterval);
  }

  public stopBGM() {
    this.isPlayingBgm = false;
    if (this.bgmIntervalId !== null) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    vol: number,
    dest: GainNode,
    time: number,
    attack: number = 0.01,
    decay: number = 0.05,
    filter: boolean = false
  ) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(vol, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      if (filter) {
        const biquad = this.ctx.createBiquadFilter();
        biquad.type = 'lowpass';
        biquad.frequency.setValueAtTime(1400, time);
        osc.connect(biquad);
        biquad.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(dest);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    } catch {
      // Audio node cleanup
    }
  }

  private playNoise(duration: number, vol: number, dest: GainNode, time: number, filterFreq: number) {
    if (!this.ctx) return;
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, time);
      filter.Q.setValueAtTime(1.5, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      whiteNoise.start(time);
      whiteNoise.stop(time + duration);
    } catch {
      // ignore
    }
  }

  private playKick(time: number, dest: GainNode) {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.frequency.setValueAtTime(120, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + 0.1);

      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(time);
      osc.stop(time + 0.15);
    } catch {
      // ignore
    }
  }

  // --- SOUND EFFECTS (SFX) ---

  public playStep() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Cute subtle cartoon step click
    this.playTone(280 + Math.random() * 60, 0.04, 'sine', 0.12, this.sfxGain, t, 0.005, 0.03);
  }

  public playHint() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Celestial magic shimmer (ascending pentatonic arpeggio)
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.25, 'sine', 0.28, this.sfxGain!, t + idx * 0.06, 0.01, 0.18);
    });
  }

  /**
   * Plays the monster's proximity roar when the rival approaches the player.
   * Attempts to load /sounds/monster_roar.mp3; if missing or failing, logs a console
   * error for debugging and immediately provides a rich, multi-layered Web Audio synthesis fallback.
   */
  public playMonsterRoar() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;

    const audioUrl = '/sounds/monster_roar.mp3';
    if (!this.attemptedAudioFiles.has(audioUrl)) {
      // Trigger background fetch (which logs debug error on 404/failure)
      this.loadAudioFile(audioUrl);
      // Immediately play the procedural fallback so game action is punchy and never blocked
      this.synthesizeMonsterRoar(t);
      return;
    }

    const cached = this.attemptedAudioFiles.get(audioUrl);
    if (cached) {
      this.playBuffer(cached, 0.48);
    } else {
      this.synthesizeMonsterRoar(t);
    }
  }

  /**
   * Plays the monster's alert sound when awakening or spotting the runner.
   * Attempts /sounds/monster_alert.mp3; if missing, logs a console error and
   * synthesizes a sharp brass warning alarm.
   */
  public playMonsterAlert() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;

    const audioUrl = '/sounds/monster_alert.mp3';
    if (!this.attemptedAudioFiles.has(audioUrl)) {
      this.loadAudioFile(audioUrl);
      this.synthesizeMonsterAlert(t);
      return;
    }

    const cached = this.attemptedAudioFiles.get(audioUrl);
    if (cached) {
      this.playBuffer(cached, 0.42);
    } else {
      this.synthesizeMonsterAlert(t);
    }
  }

  /**
   * Synthesizes a deep, visceral cartoon monster roar using Web Audio API nodes.
   * Features low-frequency LFO flutter, resonant throat sweep, sub-bass thump, and raspy breath.
   */
  private synthesizeMonsterRoar(t: number) {
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    try {
      // 1. Throat growl with LFO flutter
      const osc1 = this.ctx.createOscillator();
      const osc1Gain = this.ctx.createGain();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(102, t);
      osc1.frequency.exponentialRampToValueAtTime(46, t + 0.72);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(22, t);
      lfoGain.gain.setValueAtTime(18, t);
      lfo.connect(osc1.frequency);
      lfo.start(t);
      lfo.stop(t + 0.75);

      // Throat formant resonance filter
      const biquad = this.ctx.createBiquadFilter();
      biquad.type = 'lowpass';
      biquad.frequency.setValueAtTime(320, t);
      biquad.frequency.linearRampToValueAtTime(1150, t + 0.16);
      biquad.frequency.exponentialRampToValueAtTime(260, t + 0.72);
      biquad.Q.setValueAtTime(3.4, t);

      osc1Gain.gain.setValueAtTime(0.001, t);
      osc1Gain.gain.linearRampToValueAtTime(0.38, t + 0.035);
      osc1Gain.gain.setValueAtTime(0.36, t + 0.38);
      osc1Gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);

      osc1.connect(biquad);
      biquad.connect(osc1Gain);
      osc1Gain.connect(this.sfxGain);

      osc1.start(t);
      osc1.stop(t + 0.75);

      // 2. Sub-bass chest rumble for physical presence
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(72, t);
      subOsc.frequency.exponentialRampToValueAtTime(34, t + 0.6);

      subGain.gain.setValueAtTime(0.001, t);
      subGain.gain.linearRampToValueAtTime(0.32, t + 0.04);
      subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      subOsc.connect(subGain);
      subGain.connect(this.sfxGain);

      subOsc.start(t);
      subOsc.stop(t + 0.68);

      // 3. Raspy snarling noise layer
      const noiseDur = 0.52;
      const bufferSize = Math.floor(this.ctx.sampleRate * noiseDur);
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.7;
      }
      const noiseSource = this.ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(920, t);
      noiseFilter.Q.setValueAtTime(2.2, t);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, t);
      noiseGain.gain.linearRampToValueAtTime(0.22, t + 0.03);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + noiseDur);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.sfxGain);

      noiseSource.start(t);
      noiseSource.stop(t + noiseDur);
    } catch (err) {
      console.error('[SoundEngine] Error in synthesizeMonsterRoar:', err);
    }
  }

  /**
   * Synthesizes a striking cartoon warning alarm / monster alert sting
   */
  private synthesizeMonsterAlert(t: number) {
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      const gain2 = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';

      // Alarming minor-second clash with sharp brass envelope
      osc1.frequency.setValueAtTime(185, t);
      osc1.frequency.linearRampToValueAtTime(220, t + 0.12);
      osc1.frequency.exponentialRampToValueAtTime(95, t + 0.48);

      osc2.frequency.setValueAtTime(196, t);
      osc2.frequency.linearRampToValueAtTime(233, t + 0.12);
      osc2.frequency.exponentialRampToValueAtTime(102, t + 0.48);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, t);
      filter.frequency.linearRampToValueAtTime(1700, t + 0.09);
      filter.frequency.exponentialRampToValueAtTime(450, t + 0.48);
      filter.Q.setValueAtTime(2.5, t);

      gain1.gain.setValueAtTime(0.001, t);
      gain1.gain.linearRampToValueAtTime(0.28, t + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);

      gain2.gain.setValueAtTime(0.001, t);
      gain2.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(filter);
      gain2.connect(filter);
      filter.connect(this.sfxGain);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.52);
      osc2.stop(t + 0.52);
    } catch (err) {
      console.error('[SoundEngine] Error in synthesizeMonsterAlert:', err);
    }
  }

  public playMonsterClose() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Low thud heartbeat
    this.playTone(65, 0.18, 'sine', 0.4, this.sfxGain, t, 0.02, 0.12);
  }

  public playWin() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Triumphant victory fanfare (Major triad fanfare)
    const chords = [
      { notes: [523.25, 659.25, 783.99], time: 0, dur: 0.18 }, // C
      { notes: [587.33, 739.99, 880.00], time: 0.2, dur: 0.18 }, // D
      { notes: [659.25, 830.61, 987.77], time: 0.4, dur: 0.2 },  // E
      { notes: [1046.50, 1318.51, 1567.98], time: 0.65, dur: 0.8 }, // C octave celebration
    ];

    chords.forEach(({ notes, time, dur }) => {
      notes.forEach((freq) => {
        this.playTone(freq, dur, 'triangle', 0.35, this.sfxGain!, t + time, 0.02, dur * 0.8);
      });
    });
  }

  public playCaught() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Cartoon wobble defeat sound
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.6);

      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.7);
    } catch {
      // ignore
    }
  }

  /**
   * Plays a polished, satisfying, game-style electronic click/pop sound.
   * Has a clear tactile attack and quick fade that feels responsive, crisp, and fun
   * without being harsh, loud, piercing, or repetitive.
   *
   * @param isMovementTap If true, plays a slightly softer, subtler variation tuned for
   *                      repeated directional mobile control taps so it remains comfortable.
   */
  public playClick(isMovementTap: boolean = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;

    // Optional audio file check (if custom /sounds/button_click.mp3 exists)
    const audioUrl = '/sounds/button_click.mp3';
    if (this.attemptedAudioFiles.has(audioUrl)) {
      const cached = this.attemptedAudioFiles.get(audioUrl);
      if (cached) {
        this.playBuffer(cached, isMovementTap ? 0.16 : 0.28);
        return;
      }
    }

    try {
      // Micro-randomization of pitch (±2%) so repeated button presses and rapid taps
      // feel alive, organic, and never mechanical or repetitive.
      const pitchVariance = 1 + (Math.random() * 0.04 - 0.02);

      // --- LAYER 1: Tactile Pop Body (Soft electronic downward-sweeping sine) ---
      // Menu button: starts ~680Hz -> descends smoothly to ~300Hz in 36ms.
      // Movement tap: starts ~530Hz -> descends smoothly to ~260Hz in 22ms.
      const startFreq = (isMovementTap ? 530 : 680) * pitchVariance;
      const endFreq = (isMovementTap ? 260 : 300) * pitchVariance;
      const duration = isMovementTap ? 0.024 : 0.036;
      const bodyVol = isMovementTap ? 0.13 : 0.25;

      const bodyOsc = this.ctx.createOscillator();
      const bodyGain = this.ctx.createGain();
      const bodyFilter = this.ctx.createBiquadFilter();

      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(startFreq, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);

      // Warm lowpass smoothing filter cuts off harsh buzz, creating a pillowy, rounded pop
      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(isMovementTap ? 1300 : 1750, t);
      bodyFilter.Q.setValueAtTime(1.0, t);

      // Snappy, click-free attack (1.2ms) followed by clean exponential fade
      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.linearRampToValueAtTime(bodyVol, t + 0.0012);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      bodyOsc.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(this.sfxGain);

      bodyOsc.start(t);
      bodyOsc.stop(t + duration + 0.004);

      // --- LAYER 2: Clear Micro-Attack Transient (Soft electronic snap transient) ---
      // Gives instant tactile responsiveness ("clear attack") without harsh distortion or click glitch
      const snapOsc = this.ctx.createOscillator();
      const snapGain = this.ctx.createGain();
      const snapFilter = this.ctx.createBiquadFilter();

      const snapStartFreq = (isMovementTap ? 980 : 1350) * pitchVariance;
      const snapEndFreq = (isMovementTap ? 600 : 720) * pitchVariance;
      const snapDuration = isMovementTap ? 0.007 : 0.010;
      const snapVol = isMovementTap ? 0.045 : 0.09;

      snapOsc.type = 'triangle';
      snapOsc.frequency.setValueAtTime(snapStartFreq, t);
      snapOsc.frequency.exponentialRampToValueAtTime(snapEndFreq, t + snapDuration);

      snapFilter.type = 'bandpass';
      snapFilter.frequency.setValueAtTime(isMovementTap ? 920 : 1200, t);
      snapFilter.Q.setValueAtTime(1.8, t);

      snapGain.gain.setValueAtTime(0.0001, t);
      snapGain.gain.linearRampToValueAtTime(snapVol, t + 0.0008);
      snapGain.gain.exponentialRampToValueAtTime(0.0001, t + snapDuration);

      snapOsc.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(this.sfxGain);

      snapOsc.start(t);
      snapOsc.stop(t + snapDuration + 0.003);
    } catch {
      // Gentle fallback
      this.playTone(isMovementTap ? 480 : 620, isMovementTap ? 0.024 : 0.034, 'sine', isMovementTap ? 0.12 : 0.22, this.sfxGain, t, 0.001, 0.02);
    }
  }

  /**
   * Dedicated helper for mobile movement control taps, ensuring repeated presses are subtle and comfortable
   */
  public playMovementTap() {
    this.playClick(true);
  }

  public playBump() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Cheerful, soft rubbery wall bump thud
    this.playTone(160, 0.06, 'triangle', 0.22, this.sfxGain, t, 0.005, 0.05);
    this.playTone(110, 0.09, 'sine', 0.18, this.sfxGain, t + 0.02, 0.005, 0.07);
  }

  public playFruitCollect() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Cheerful rising two-tone coin/fruit chime
    this.playTone(659.25, 0.08, 'sine', 0.25, this.sfxGain, t, 0.005, 0.05);
    this.playTone(987.77, 0.14, 'sine', 0.28, this.sfxGain, t + 0.06, 0.005, 0.1);
  }

  public playPowerUpStun() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Magical electric freeze zap
    const notes = [587.33, 739.99, 880.00, 1174.66, 1479.98];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'triangle', 0.32, this.sfxGain!, t + idx * 0.04, 0.01, 0.12);
    });
  }

  public playPowerUpFrighten() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Classic arcade power pellet chime
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.16, 'sawtooth', 0.2, this.sfxGain!, t + idx * 0.045, 0.01, 0.1, true);
    });
  }

  public playMonsterBanish() {
    this.initContext();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Triumphant monster chomped/banished warp fanfare
    const chords = [
      [523.25, 659.25, 783.99],
      [659.25, 830.61, 987.77],
      [1046.50, 1318.51, 1567.98]
    ];
    chords.forEach((chord, step) => {
      chord.forEach((freq) => {
        this.playTone(freq, 0.16, 'triangle', 0.3, this.sfxGain!, t + step * 0.08, 0.01, 0.12);
      });
    });
  }
}

export const soundManager = new SoundEngine();
