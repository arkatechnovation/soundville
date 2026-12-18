/**
 * Shared master acoustic clock & signal engine.
 *
 * Every visual animation on the Soundville website — the Three.js woofer and
 * midrange excursion, acoustic pressure wavefronts, twin analog VU meters,
 * amplifier OLED spectrum, cinema screen silk shader, turntable 33⅓ RPM
 * platter, warm cove lighting, top EqualizerBar, and the Reference Acoustics
 * harmonic wave band — samples this single singleton so all motion stays
 * tightly synchronized with zero phase drift.
 *
 * Audio output is strictly opt-in (muted by default) via a gentle, warm
 * Web Audio API ambient harmonic score locked to the exact same 84 BPM clock.
 */

export const SPECTRUM_BANDS = 48;
export const SCORE_BPM = 84;
const BEAT_SEC = 60 / SCORE_BPM; // ~0.7143 s
const BAR_SEC = BEAT_SEC * 4; // ~2.8571 s
const PHRASE_SEC = BAR_SEC * 8; // ~22.857 s (whisper -> orchestral swell -> calm)

export type AcousticFrame = {
  /** Monotonic musical time in seconds (pauses cleanly when paused). */
  musicTime: number;
  /** Monotonic real time in seconds (for subtle UI/camera damping). */
  wallTime: number;
  /** Whether playback is currently active. */
  playing: boolean;
  /** Whether optional Web Audio sound is enabled. */
  soundOn: boolean;
  /** Smooth 0..1 playback ramp (decays gracefully to 0 when paused). */
  activity: number;
  /** Long-arc dynamic contour 0.22..1.0 ("whisper to orchestral swell"). */
  swell: number;
  /** Sub-bass impulse 0..1 (30–80 Hz). */
  sub: number;
  /** Stereo bass energy 0..1 (50–160 Hz) driving woofer piston excursion. */
  bassL: number;
  bassR: number;
  /** Instantaneous signed woofer displacement -1..1 (low-frequency piston). */
  wooferDispL: number;
  wooferDispR: number;
  /** Stereo midrange energy 0..1 (250–2500 Hz). */
  midL: number;
  midR: number;
  /** Instantaneous signed midrange displacement -1..1. */
  midDispL: number;
  midDispR: number;
  /** High-frequency shimmer 0..1 (3–16 kHz). */
  treble: number;
  /** Damped ANSI-style analog VU needle deflection 0..1 (0.72 ≈ 0 dB). */
  vuL: number;
  vuR: number;
  /** Live estimated RMS readout in dBFS (-48..+1.5). */
  dbReadout: number;
  /** Current turntable angular position in radians (33⅓ RPM when playing). */
  platterAngle: number;
  /** Monotonically incrementing integer on each bass wavefront pulse. */
  pulseIndex: number;
  /** Strength (0..1) of the most recent bass wavefront pulse. */
  pulseStrength: number;
  /** Normalized 48-band spectrum (0..1), smoothed with attack/release. */
  bands: Float32Array;
  /** Peak-hold caps for the 48-band spectrum (0..1). */
  peaks: Float32Array;
  /** Current dynamic label ("Whisper" | "Intimate" | "Balanced" | "Crescendo"). */
  dynamicLabel: string;
};

type StateListener = (state: { playing: boolean; soundOn: boolean }) => void;

const TURNTABLE_RAD_PER_SEC = (33.3333 / 60) * Math.PI * 2; // ~3.4907 rad/s

// Warm audiophile chord progression (Dm9 -> Bbmaj9 -> Gm9 -> A7sus4), Hz
const CHORDS: number[][] = [
  [73.42, 146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [58.27, 116.54, 174.61, 220.0, 261.63, 293.66], // Bbmaj9
  [49.0, 98.0, 146.83, 220.0, 233.08, 293.66], // Gm9
  [55.0, 110.0, 164.81, 220.0, 293.66, 329.63], // A7sus4
];

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

class AcousticEngine {
  private playing = !prefersReducedMotion();
  private soundOn = false;
  private lastNow = -1;
  private musicTime = 4.2; // Start mid-phrase with tasteful, alive energy
  private wallTime = 0;
  private activity = this.playing ? 1 : 0;
  private platterAngle = 0.6;
  private platterSpeed = this.playing ? TURNTABLE_RAD_PER_SEC : 0;

  private vuL = 0.42;
  private vuR = 0.39;
  private vuVelL = 0;
  private vuVelR = 0;

  private lastBeatSlot = -1;
  private pulseIndex = 0;
  private pulseStrength = 0.6;

  private bands = new Float32Array(SPECTRUM_BANDS);
  private peaks = new Float32Array(SPECTRUM_BANDS);
  private listeners = new Set<StateListener>();

  // Optional Web Audio ambient synth
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGains: GainNode[] = [];
  private subOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private activeChordIdx = -1;

  private frame: AcousticFrame;

  constructor() {
    // Seed calm, balanced initial spectrum so frame 0 looks composed
    for (let i = 0; i < SPECTRUM_BANDS; i++) {
      const u = i / (SPECTRUM_BANDS - 1);
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI) * (1 - u * 0.28);
      const v = clamp01(0.14 + env * 0.46 + Math.sin(i * 0.85) * 0.08);
      this.bands[i] = this.playing ? v : v * 0.35;
      this.peaks[i] = this.bands[i];
    }
    this.frame = {
      musicTime: this.musicTime,
      wallTime: 0,
      playing: this.playing,
      soundOn: false,
      activity: this.activity,
      swell: 0.58,
      sub: 0.35,
      bassL: 0.42,
      bassR: 0.4,
      wooferDispL: 0,
      wooferDispR: 0,
      midL: 0.36,
      midR: 0.38,
      midDispL: 0,
      midDispR: 0,
      treble: 0.26,
      vuL: this.playing ? 0.42 : 0.04,
      vuR: this.playing ? 0.39 : 0.04,
      dbReadout: -14.2,
      platterAngle: this.platterAngle,
      pulseIndex: 0,
      pulseStrength: 0.5,
      bands: this.bands,
      peaks: this.peaks,
      dynamicLabel: "Balanced",
    };
  }

  getState() {
    return { playing: this.playing, soundOn: this.soundOn };
  }

  subscribe(fn: StateListener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  setPlaying(next: boolean) {
    if (this.playing === next) return;
    this.playing = next;
    this.syncAudioGain();
    this.emit();
  }

  togglePlaying() {
    this.setPlaying(!this.playing);
  }

  async toggleSound(): Promise<boolean> {
    return this.setSoundOn(!this.soundOn);
  }

  async setSoundOn(next: boolean): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (next) {
      try {
        this.ensureAudio();
        if (this.audioCtx && this.audioCtx.state === "suspended") {
          await this.audioCtx.resume();
        }
        this.soundOn = true;
        if (!this.playing) this.playing = true;
        this.syncAudioGain();
        this.emit();
        return true;
      } catch {
        this.soundOn = false;
        this.emit();
        return false;
      }
    }
    this.soundOn = false;
    this.syncAudioGain();
    this.emit();
    return false;
  }

  private ensureAudio() {
    if (this.audioCtx) return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) throw new Error("Web Audio unavailable");

    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.7;

    // Gentle stereo-safe warmth via soft shelving
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = "lowshelf";
    bassShelf.frequency.value = 140;
    bassShelf.gain.value = 3.5;

    filter.connect(bassShelf);
    bassShelf.connect(master);
    master.connect(ctx.destination);

    const chord = CHORDS[0];
    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? "sine" : i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = (i - 2.5) * 3.2; // subtle lush chorus width
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.22 : i === 1 ? 0.14 : 0.075;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscs.push(osc);
      gains.push(g);
    });

    // Soft acoustic sub-pulse oscillator
    const subOsc = ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.value = chord[0];
    const subGain = ctx.createGain();
    subGain.gain.value = 0.0001;
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start();

    this.audioCtx = ctx;
    this.masterGain = master;
    this.filterNode = filter;
    this.padOscs = oscs;
    this.padGains = gains;
    this.subOsc = subOsc;
    this.subGain = subGain;
    this.activeChordIdx = 0;
  }

  private syncAudioGain() {
    if (!this.audioCtx || !this.masterGain) return;
    const now = this.audioCtx.currentTime;
    const target = this.soundOn && this.playing ? 0.16 : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, target > 0.01 ? 0.35 : 0.18);
  }

  private updateAudio(chordIdx: number, swell: number, triggerSub: boolean, subStrength: number) {
    if (!this.soundOn || !this.playing || !this.audioCtx || !this.filterNode) return;
    const now = this.audioCtx.currentTime;
    if (chordIdx !== this.activeChordIdx) {
      this.activeChordIdx = chordIdx;
      const chord = CHORDS[chordIdx];
      this.padOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(chord[i], now, 0.22);
      });
      if (this.subOsc) {
        this.subOsc.frequency.setTargetAtTime(chord[0], now, 0.08);
      }
      void this.padGains;
    }
    this.filterNode.frequency.setTargetAtTime(360 + swell * 980, now, 0.12);
    if (triggerSub && this.subGain && this.subOsc) {
      const root = CHORDS[chordIdx][0];
      this.subOsc.frequency.cancelScheduledValues(now);
      this.subOsc.frequency.setValueAtTime(root * 1.18, now);
      this.subOsc.frequency.exponentialRampToValueAtTime(root, now + 0.14);
      this.subGain.gain.cancelScheduledValues(now);
      this.subGain.gain.setValueAtTime(0.0001, now);
      this.subGain.gain.linearRampToValueAtTime(0.24 * subStrength, now + 0.03);
      this.subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    }
  }

  /**
   * Advances (at most once per animation frame) and returns the shared frame.
   * Multiple consumers calling `sample(now)` within the same rAF get identical values.
   */
  sample(nowMs?: number): AcousticFrame {
    const now =
      nowMs !== undefined
        ? nowMs
        : typeof performance !== "undefined"
          ? performance.now()
          : Date.now();

    if (this.lastNow < 0) {
      this.lastNow = now;
      return this.frame;
    }
    const rawDt = (now - this.lastNow) * 0.001;
    if (rawDt < 0.001) return this.frame;
    this.lastNow = now;
    const dt = Math.min(rawDt, 0.05);

    this.wallTime += dt;
    const targetAct = this.playing ? 1 : 0;
    this.activity += (targetAct - this.activity) * (1 - Math.exp(-dt * (this.playing ? 3.2 : 2.6)));
    if (this.activity < 0.001 && !this.playing) this.activity = 0;

    if (this.playing) {
      this.musicTime += dt;
    }

    // Authentic direct-drive turntable spin-up / gentle brake
    const targetRpm = this.playing ? TURNTABLE_RAD_PER_SEC : 0;
    this.platterSpeed +=
      (targetRpm - this.platterSpeed) * (1 - Math.exp(-dt * (this.playing ? 2.4 : 1.5)));
    this.platterAngle = (this.platterAngle + this.platterSpeed * dt) % (Math.PI * 2);

    const t = this.musicTime;
    const phrasePos = (t % PHRASE_SEC) / PHRASE_SEC;
    // Smooth orchestral dynamic arc: calm whisper -> rich bloom -> crescendo -> graceful release
    const rawSwell =
      0.34 +
      0.44 * (0.5 - 0.5 * Math.cos(phrasePos * Math.PI * 2 - 0.4)) +
      0.16 * Math.sin(phrasePos * Math.PI * 4) +
      0.06 * Math.sin(t * 0.9);
    const swell = clamp01(rawSwell);

    // 84 BPM syncopated cinematic pulse (beats 1, 2.5, 3, gentle brush on 4)
    const beatFloat = t / BEAT_SEC;
    const barBeat = beatFloat % 4;
    const beatInSlot = beatFloat % 1;
    const halfBeatSlot = Math.floor(beatFloat * 2);
    const slotInBar = ((halfBeatSlot % 8) + 8) % 8;
    const slotWeights = [1.0, 0.0, 0.36, 0.58, 0.82, 0.0, 0.42, 0.24];
    const slotPhase = (beatFloat * 2) % 1;

    // Smooth percussive envelope (fast 35ms attack, warm exponential tail)
    const kickEnv = (phase: number, decay: number) => {
      const attack = 1 - Math.exp(-phase * 28);
      return attack * Math.exp(-phase * decay);
    };

    const currentWeight = slotWeights[slotInBar];
    const prevWeight = slotWeights[(slotInBar + 7) % 8];
    const pulse =
      currentWeight * kickEnv(slotPhase, 4.1) + prevWeight * kickEnv(slotPhase + 1, 4.1);

    // Trigger discrete acoustic wavefront on primary downbeats (slots 0 and 4, and strong 3)
    let triggerSub = false;
    if (this.playing && halfBeatSlot !== this.lastBeatSlot) {
      this.lastBeatSlot = halfBeatSlot;
      if (slotInBar === 0 || slotInBar === 4 || (slotInBar === 3 && swell > 0.62)) {
        this.pulseIndex += 1;
        this.pulseStrength = clamp01((0.45 + 0.55 * swell) * slotWeights[slotInBar]);
        triggerSub = slotInBar === 0 || slotInBar === 4;
      }
    }

    const chordIdx = Math.floor(t / (BAR_SEC * 2)) % CHORDS.length;
    this.updateAudio(chordIdx, swell, triggerSub, 0.55 + 0.45 * swell);

    // Warm cello/double-bass sustain + kick impulse
    const act = this.activity;
    const cello = 0.26 + 0.22 * Math.sin(t * 1.15) + 0.1 * Math.sin(t * 2.3 + 0.7);
    const sub = clamp01((pulse * 0.78 + cello * 0.35) * (0.42 + 0.68 * swell)) * act;

    const stereoPan = Math.sin(t * 0.72) * 0.08 + Math.sin(t * 1.9) * 0.05;
    const bassBase = clamp01((pulse * 0.68 + cello * 0.48) * (0.45 + 0.65 * swell)) * act;
    const bassL = clamp01(bassBase * (1 + stereoPan * 0.5));
    const bassR = clamp01(bassBase * (1 - stereoPan * 0.5));

    // Realistic visual woofer excursion: combines crisp outward impulse with sub-harmonic oscillation
    const lowOsc =
      Math.sin(t * 19.5) * 0.52 + Math.sin(t * 31.0 + 0.8) * 0.28 + Math.sin(t * 11.2) * 0.2;
    const wooferDispL = (pulse * 0.58 * (0.5 + 0.5 * swell) * act + lowOsc * bassL * 0.62);
    const wooferDispR = (pulse * 0.55 * (0.5 + 0.5 * swell) * act + Math.sin(t * 19.5 + 0.14) * bassR * 0.48 + Math.sin(t * 31.0 + 0.95) * bassR * 0.22);

    // Expressive midrange (piano/strings/vocal harmonic phrasing)
    const arpeggio = kickEnv((beatFloat * 2 + 0.02) % 1, 2.8) * 0.35;
    const strings =
      0.34 +
      0.24 * Math.sin(t * 1.65 + 0.5) +
      0.16 * Math.sin(t * 3.1 - 0.4) +
      0.1 * Math.cos(barBeat * Math.PI * 0.5);
    const midBase = clamp01((strings * 0.76 + arpeggio) * (0.4 + 0.7 * swell)) * act;
    const midL = clamp01(midBase * (1 - stereoPan * 1.3));
    const midR = clamp01(midBase * (1 + stereoPan * 1.3));
    const midDispL = (Math.sin(t * 42.0) * 0.65 + Math.sin(t * 67.0) * 0.35) * midL;
    const midDispR = (Math.sin(t * 42.0 + 0.45) * 0.65 + Math.sin(t * 67.0 + 0.3) * 0.35) * midR;

    // Airy high-frequency shimmer (cymbal brush / harmonic overtones)
    const hat = kickEnv(beatInSlot, 6.2) * 0.26 + kickEnv((beatInSlot + 0.5) % 1, 7.5) * 0.2;
    const treble =
      clamp01((0.2 + 0.22 * Math.sin(t * 2.8 + 1.1) + hat) * (0.35 + 0.72 * swell)) * act;

    // Damped second-order spring ballistics for analog VU meter needles (~300ms response, slight authentic overshoot)
    const targetVuL = clamp01((0.12 * act + (bassL * 0.52 + midL * 0.38 + treble * 0.16) * 1.48));
    const targetVuR = clamp01((0.12 * act + (bassR * 0.5 + midR * 0.4 + treble * 0.17) * 1.48));
    const stiffness = 115;
    const damping = 16.5;
    this.vuVelL += ((targetVuL - this.vuL) * stiffness - this.vuVelL * damping) * dt;
    this.vuVelR += ((targetVuR - this.vuR) * stiffness - this.vuVelR * damping) * dt;
    this.vuL = clamp01(this.vuL + this.vuVelL * dt);
    this.vuR = clamp01(this.vuR + this.vuVelR * dt);

    // 48-band realistic pink-tilted musical spectrum (synced directly to sub/bass/mid/treble)
    const attackRate = 1 - Math.exp(-dt * 20);
    const releaseRate = 1 - Math.exp(-dt * 6.2);
    const peakDecay = dt * 0.34;
    for (let i = 0; i < SPECTRUM_BANDS; i++) {
      const u = i / (SPECTRUM_BANDS - 1);
      // Smooth frequency-band crossover weights
      const wSub = Math.exp(-Math.pow((u - 0.06) / 0.1, 2));
      const wBass = Math.exp(-Math.pow((u - 0.2) / 0.14, 2));
      const wMid = Math.exp(-Math.pow((u - 0.48) / 0.22, 2));
      const wTreble = Math.exp(-Math.pow((u - 0.8) / 0.2, 2));

      // Harmonic formant ripples that drift smoothly (never multiplied by changing mouse speed!)
      const formant =
        0.72 +
        0.22 * Math.sin(u * 19.0 - t * 2.4 + chordIdx * 1.1) +
        0.16 * Math.sin(u * 37.0 + t * 3.8) +
        0.1 * Math.cos(u * 59.0 - t * 5.2);

      // Gentle architectural edge taper
      const edge = Math.min(1, u * 9 + 0.38) * (1 - Math.pow(u, 3.2) * 0.42);
      const target = clamp01(
        (wSub * sub * 0.92 +
          wBass * bassBase * 0.96 +
          wMid * midBase * 0.88 +
          wTreble * treble * 0.78) *
          formant *
          edge,
      );

      const cur = this.bands[i];
      const next = cur + (target - cur) * (target > cur ? attackRate : releaseRate);
      this.bands[i] = next;
      this.peaks[i] = next >= this.peaks[i] ? next : Math.max(next, this.peaks[i] - peakDecay);
    }

    const avgVu = (this.vuL + this.vuR) * 0.5;
    const dbReadout = act < 0.02 ? -48 : -32 + avgVu * 33.5;
    const dynamicLabel = !this.playing
      ? "Paused"
      : swell < 0.42
        ? "Whisper"
        : swell < 0.62
          ? "Intimate"
          : swell < 0.78
            ? "Balanced"
            : "Crescendo";

    this.frame.musicTime = t;
    this.frame.wallTime = this.wallTime;
    this.frame.playing = this.playing;
    this.frame.soundOn = this.soundOn;
    this.frame.activity = act;
    this.frame.swell = swell;
    this.frame.sub = sub;
    this.frame.bassL = bassL;
    this.frame.bassR = bassR;
    this.frame.wooferDispL = Math.max(-1, Math.min(1, wooferDispL));
    this.frame.wooferDispR = Math.max(-1, Math.min(1, wooferDispR));
    this.frame.midL = midL;
    this.frame.midR = midR;
    this.frame.midDispL = Math.max(-1, Math.min(1, midDispL));
    this.frame.midDispR = Math.max(-1, Math.min(1, midDispR));
    this.frame.treble = treble;
    this.frame.vuL = this.vuL;
    this.frame.vuR = this.vuR;
    this.frame.dbReadout = dbReadout;
    this.frame.platterAngle = this.platterAngle;
    this.frame.pulseIndex = this.pulseIndex;
    this.frame.pulseStrength = this.pulseStrength;
    this.frame.dynamicLabel = dynamicLabel;
    return this.frame;
  }
}

export const acousticEngine = new AcousticEngine();
