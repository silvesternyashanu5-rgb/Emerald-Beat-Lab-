import { MasterParams, StepCell, Track, TrackType } from '../types/daw';
import {
  DEFAULT_CUSTOM_SYNTH,
  getStepDurationSec,
  getStepSwingOffsetSec,
  midiToFreq,
  TRACK_DEFAULTS,
} from '../utils/dawLogic';
import {
  applyClickFreeAD,
  buildAnalogSaturationCurve,
  buildBassWarmthCurve,
  buildMetallicBuffer,
  buildNoiseBuffer,
  buildStudioImpulseResponse,
  clampHz,
} from './voiceHelpers';

interface ActiveVoiceHandle {
  chokeGain: GainNode;
  endTime: number;
}

interface MasterGraphNodes {
  ctx: BaseAudioContext;
  input: AudioNode;
  delaySend: AudioNode;
  reverbSend: AudioNode;
  hpf: BiquadFilterNode;
  lpf: BiquadFilterNode;
  drive: WaveShaperNode;
  delay: DelayNode;
  delayWet: GainNode;
  reverb: ConvolverNode;
  reverbWet: GainNode;
  masterGain: GainNode;
  analyser?: AnalyserNode;
  noiseBuffer: AudioBuffer;
  metallicBuffer: AudioBuffer;
  activeBassVoices: Map<string, ActiveVoiceHandle>;
  activeHatVoices: Map<string, ActiveVoiceHandle>;
}

const DEFAULT_MASTER_GRAPH: MasterParams = {
  vol: 0.85,
  hpf: 28,
  lpf: 16500,
  delayMix: 0.22,
  reverbMix: 0.28,
  drive: 0.14,
};

export class BeatAudioEngine {
  private ctx: AudioContext | null = null;
  private graph: MasterGraphNodes | null = null;
  private satCurveCache = new Map<number, Float32Array<ArrayBuffer>>();
  private bassCurveCache = new Map<number, Float32Array<ArrayBuffer>>();

  private getSaturationCurve(amount = 0): Float32Array<ArrayBuffer> {
    const key = Math.round(Math.max(0, Math.min(1, amount)) * 20);
    let cached = this.satCurveCache.get(key);
    if (!cached) {
      cached = buildAnalogSaturationCurve(key / 20);
      this.satCurveCache.set(key, cached);
    }
    return cached;
  }

  private getBassCurve(amount = 0.45): Float32Array<ArrayBuffer> {
    const key = Math.round(Math.max(0, Math.min(1, amount)) * 20);
    let cached = this.bassCurveCache.get(key);
    if (!cached) {
      cached = buildBassWarmthCurve(key / 20);
      this.bassCurveCache.set(key, cached);
    }
    return cached;
  }

  ensureContext(master?: MasterParams, bpm = 122): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.graph = this.buildMasterGraph(this.ctx, master, bpm, true);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getCurrentTime(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  getAnalyser(): AnalyserNode | null {
    return this.graph?.analyser || null;
  }

  private buildMasterGraph(
    ctx: BaseAudioContext,
    master: MasterParams = DEFAULT_MASTER_GRAPH,
    bpm = 122,
    attachAnalyser = false
  ): MasterGraphNodes {
    const noiseBuffer = buildNoiseBuffer(ctx, 2.0);
    const metallicBuffer = buildMetallicBuffer(ctx, 1.4);

    // 1. Sub rumble cleanup HPF
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = Math.max(20, Math.min(200, master.hpf || 28));
    hpf.Q.value = 0.7;

    // 2. Mastering Musical EQ: warm sub weight + mud carve + air sheen
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 64;
    lowShelf.gain.value = 2.4;

    const mudCarve = ctx.createBiquadFilter();
    mudCarve.type = 'peaking';
    mudCarve.frequency.value = 310;
    mudCarve.Q.value = 0.9;
    mudCarve.gain.value = -1.6;

    const airShelf = ctx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.value = 9200;
    airShelf.gain.value = 1.6;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = master.lpf || 16500;
    lpf.Q.value = 0.65;

    // 3. Clean normalized analog saturation (linear at low signals, zero fuzz!)
    const drive = ctx.createWaveShaper();
    drive.curve = this.getSaturationCurve(master.drive);
    drive.oversample = '2x';

    // 4. Sculpted Delay Bus (no bass mud, warm filtered echoes)
    const delayHp = ctx.createBiquadFilter();
    delayHp.type = 'highpass';
    delayHp.frequency.value = 240;

    const delay = ctx.createDelay(2.0);
    delay.delayTime.value = Math.min(1.8, (60 / Math.max(55, bpm)) * 0.375);

    const delayLp = ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 3400;

    const fb = ctx.createGain();
    fb.gain.value = 0.28;

    const delayWet = ctx.createGain();
    delayWet.gain.value = (master.delayMix ?? 0.22) * 0.72;

    delayHp.connect(delay);
    delay.connect(delayLp);
    delayLp.connect(fb);
    fb.connect(delay);
    delayLp.connect(delayWet);

    // 5. Warm Studio Reverb Bus (high-passed & air-damped so sub/kicks stay tight)
    const reverbHp = ctx.createBiquadFilter();
    reverbHp.type = 'highpass';
    reverbHp.frequency.value = 210;

    const reverb = ctx.createConvolver();
    reverb.buffer = buildStudioImpulseResponse(ctx, 1.65, 2.8);

    const reverbLp = ctx.createBiquadFilter();
    reverbLp.type = 'lowpass';
    reverbLp.frequency.value = 5400;

    const reverbWet = ctx.createGain();
    reverbWet.gain.value = (master.reverbMix ?? 0.28) * 0.68;

    reverbHp.connect(reverb);
    reverb.connect(reverbLp);
    reverbLp.connect(reverbWet);

    // 6. Two-stage Mastering Glue + Brickwall Safety Limiter + True-Peak Trim
    const masterGain = ctx.createGain();
    masterGain.gain.value = (master.vol ?? 0.85) * 1.08;

    const glueComp = ctx.createDynamicsCompressor();
    glueComp.threshold.value = -15;
    glueComp.knee.value = 14;
    glueComp.ratio.value = 2.2;
    glueComp.attack.value = 0.014;
    glueComp.release.value = 0.14;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2.4;
    limiter.knee.value = 1.5;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.06;

    const safetyTrim = ctx.createGain();
    safetyTrim.gain.value = 0.95;

    hpf.connect(lowShelf);
    lowShelf.connect(mudCarve);
    mudCarve.connect(airShelf);
    airShelf.connect(lpf);
    lpf.connect(drive);
    drive.connect(masterGain);

    delayWet.connect(masterGain);
    reverbWet.connect(masterGain);

    masterGain.connect(glueComp);
    glueComp.connect(limiter);
    limiter.connect(safetyTrim);

    let analyser: AnalyserNode | undefined;
    if (attachAnalyser) {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      safetyTrim.connect(analyser);
      analyser.connect(ctx.destination);
    } else {
      safetyTrim.connect(ctx.destination);
    }

    return {
      ctx,
      input: hpf,
      delaySend: delayHp,
      reverbSend: reverbHp,
      hpf,
      lpf,
      drive,
      delay,
      delayWet,
      reverb,
      reverbWet,
      masterGain,
      analyser,
      noiseBuffer,
      metallicBuffer,
      activeBassVoices: new Map(),
      activeHatVoices: new Map(),
    };
  }

  syncMasterParams(master: MasterParams, bpm: number) {
    if (!this.ctx || !this.graph) return;
    const now = this.ctx.currentTime;
    this.graph.masterGain.gain.setTargetAtTime(master.vol * 1.08, now, 0.02);
    this.graph.hpf.frequency.setTargetAtTime(Math.max(20, master.hpf), now, 0.02);
    this.graph.lpf.frequency.setTargetAtTime(master.lpf, now, 0.02);
    this.graph.drive.curve = this.getSaturationCurve(master.drive);
    this.graph.delay.delayTime.setTargetAtTime(Math.min(1.8, (60 / Math.max(55, bpm)) * 0.375), now, 0.03);
    this.graph.delayWet.gain.setTargetAtTime(master.delayMix * 0.72, now, 0.02);
    this.graph.reverbWet.gain.setTargetAtTime(master.reverbMix * 0.68, now, 0.02);
  }

  applyAutomationAtStep(
    tracks: Track[],
    barIndex: number,
    stepIndex: number,
    stepCount: number,
    hitTime: number,
    master: MasterParams
  ) {
    if (!this.ctx || !this.graph) return;
    const levelTrk = tracks.find((t) => t.type === 'autoLevel' && !t.muted && t.clips[barIndex]);
    const filterTrk = tracks.find((t) => t.type === 'autoFilter' && !t.muted && t.clips[barIndex]);

    if (levelTrk) {
      const beatPhase = (stepIndex % 4) / 4;
      const duckFactor = 0.62 + 0.38 * beatPhase;
      this.graph.masterGain.gain.setTargetAtTime(master.vol * 1.08 * duckFactor, hitTime, 0.015);
    }

    if (filterTrk) {
      const progress = stepIndex / Math.max(1, stepCount - 1);
      const sweptFreq = 700 + progress * (master.lpf - 700);
      this.graph.lpf.frequency.setTargetAtTime(Math.max(420, sweptFreq), hitTime, 0.02);
    }
  }

  previewSoundType(type: TrackType, master?: MasterParams, bpm = 122) {
    const ctx = this.ensureContext(master, bpm);
    const cfg = TRACK_DEFAULTS[type];
    const dummyTrack: Track = {
      id: `preview_${type}`,
      name: cfg.name,
      type,
      category: cfg.category,
      clipKind: cfg.clipKind,
      color: cfg.color,
      clipBg: cfg.clipBg,
      clipBorder: cfg.clipBorder,
      clipText: cfg.clipText,
      clipLabel: cfg.clipLabel,
      vol: cfg.vol,
      pan: 0,
      pitch: cfg.pitch,
      cutoff: cfg.cutoff,
      q: cfg.q,
      drive: cfg.drive,
      send: cfg.send,
      muted: false,
      solo: false,
      clips: [],
      steps: [],
    };
    const now = ctx.currentTime + 0.015;
    this.triggerStep(dummyTrack, { active: true, vel: 0.92, note: cfg.defaultNote }, now, 0.14);
  }

  triggerMetronome(isDownbeat: boolean, time: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDownbeat ? 1120 : 760, time);
    const stopAt = applyClickFreeAD(env.gain, isDownbeat ? 0.18 : 0.13, time, 0.002, 0.045);
    osc.connect(env);
    env.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(stopAt);
  }

  triggerStep(
    track: Track,
    stepObj: StepCell,
    time: number,
    stepDuration: number,
    overrideGraph?: MasterGraphNodes
  ) {
    const activeGraph = overrideGraph || this.graph;
    if (!activeGraph) return;
    const ctx = activeGraph.ctx;

    if (track.clipKind === 'auto') return;

    const vel = Math.max(0.1, Math.min(1, stepObj.vel ?? 0.85));
    const gainLevel = Math.max(0.0001, (track.vol ?? 0.85) * vel);

    const trkGain = ctx.createGain();
    trkGain.gain.setValueAtTime(gainLevel, time);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, track.pan || 0)), time);

    const trkFilter = ctx.createBiquadFilter();
    trkFilter.type = 'lowpass';
    trkFilter.frequency.setValueAtTime(clampHz(track.cutoff || 9000, 120, 16000), time);
    trkFilter.Q.setValueAtTime(Math.max(0.5, Math.min(8, track.q || 0.9)), time);

    trkGain.connect(panner);
    panner.connect(trkFilter);

    const trackDriveAmt = track.drive || 0;
    let postNode: AudioNode = trkFilter;
    if (trackDriveAmt > 0.015) {
      const trkDrive = ctx.createWaveShaper();
      trkDrive.curve = this.getSaturationCurve(trackDriveAmt * 0.72);
      trkFilter.connect(trkDrive);
      postNode = trkDrive;
    }
    postNode.connect(activeGraph.input);

    if ((track.send || 0) > 0.01) {
      const sendGain = ctx.createGain();
      sendGain.gain.setValueAtTime(Math.min(0.85, track.send), time);
      postNode.connect(sendGain);
      sendGain.connect(activeGraph.delaySend);
      sendGain.connect(activeGraph.reverbSend);
    }

    // Bass tracks use monophonic anti-mud voice choke so overlapping notes stay razor clean
    let voiceOut: AudioNode = trkGain;
    let bassEndTimeEstimate = time + Math.max(0.55, stepDuration * 4.5);
    let bassChokeNode: GainNode | null = null;
    if (track.category === 'Bass & Sub') {
      const prev = activeGraph.activeBassVoices.get(track.id);
      if (prev && prev.endTime > time) {
        try {
          prev.chokeGain.gain.cancelScheduledValues(time);
          prev.chokeGain.gain.setValueAtTime(1.0, time);
          prev.chokeGain.gain.linearRampToValueAtTime(0, time + 0.011);
        } catch {
          // ignore
        }
      }
      bassChokeNode = ctx.createGain();
      bassChokeNode.gain.setValueAtTime(1.0, time);
      bassChokeNode.connect(trkGain);
      voiceOut = bassChokeNode;
    }

    const defaultMidi = TRACK_DEFAULTS[track.type]?.defaultNote ?? 60;
    const freq = midiToFreq(stepObj.note ?? defaultMidi, track.pitch ?? 0);
    const baseFreq = midiToFreq(defaultMidi, 0);
    const pitchRatio = Math.max(0.35, Math.min(3.5, freq / Math.max(1, baseFreq)));
    const noiseBuf = activeGraph.noiseBuffer;
    const metalBuf = activeGraph.metallicBuffer;

    // Helper: create a warm, audible bass frequency (keeps sub in chest sweet spot 36–130 Hz)
    const safeSubFreq = clampHz(freq, 36, 260);
    const setBassChokeWindow = (stopAt: number) => {
      if (bassChokeNode) {
        bassEndTimeEstimate = stopAt;
        activeGraph.activeBassVoices.set(track.id, {
          chokeGain: bassChokeNode,
          endTime: bassEndTimeEstimate,
        });
      }
    };

    switch (track.type) {
      // ==================== DRUMS & 808 ====================
      case 'kick808':
      case 'kick':
      case 'subKick':
      case 'drillKick':
      case 'acousticKick': {
        const isSub = track.type === 'subKick';
        const is808 = track.type === 'kick808';
        const isDrill = track.type === 'drillKick';
        const isAcoustic = track.type === 'acousticKick';

        const startHz = clampHz((isDrill ? 210 : is808 ? 185 : isAcoustic ? 155 : isSub ? 132 : 172) * pitchRatio, 65, 720);
        const punchHz = clampHz((isSub ? 52 : isAcoustic ? 62 : 58) * pitchRatio, 36, 260);
        const tailHz = clampHz((isSub ? 38 : isAcoustic ? 48 : 42) * pitchRatio, 30, 190);
        const dur = isSub ? 0.44 : is808 ? 0.38 : isDrill ? 0.25 : isAcoustic ? 0.23 : 0.27;

        const bodyOsc = ctx.createOscillator();
        const bodyWarmth = ctx.createWaveShaper();
        const bodyLp = ctx.createBiquadFilter();
        const bodyEnv = ctx.createGain();
        bodyOsc.type = isDrill ? 'triangle' : 'sine';
        bodyOsc.frequency.setValueAtTime(startHz, time);
        bodyOsc.frequency.exponentialRampToValueAtTime(punchHz, time + 0.042);
        bodyOsc.frequency.exponentialRampToValueAtTime(tailHz, time + dur * 0.88);

        bodyWarmth.curve = this.getBassCurve(isDrill ? 0.48 : is808 ? 0.3 : 0.18);
        bodyLp.type = 'lowpass';
        bodyLp.frequency.setValueAtTime(isDrill ? 520 : isAcoustic ? 380 : 320, time);

        const stopBody = applyClickFreeAD(bodyEnv.gain, 0.96, time, 0.002, dur);
        bodyOsc.connect(bodyWarmth);
        bodyWarmth.connect(bodyLp);
        bodyLp.connect(bodyEnv);
        bodyEnv.connect(voiceOut);
        bodyOsc.start(time);
        bodyOsc.stop(stopBody);

        // Beater / punch transient click for crisp mix cut-through
        const clickNoise = ctx.createBufferSource();
        clickNoise.buffer = noiseBuf;
        const clickBp = ctx.createBiquadFilter();
        clickBp.type = 'bandpass';
        clickBp.frequency.setValueAtTime(clampHz((isDrill ? 2800 : isAcoustic ? 2100 : 1450) * pitchRatio, 550, 7200), time);
        clickBp.Q.setValueAtTime(1.4, time);
        const clickEnv = ctx.createGain();
        const stopClick = applyClickFreeAD(clickEnv.gain, isAcoustic ? 0.42 : isDrill ? 0.48 : 0.28, time, 0.001, 0.018);
        clickNoise.connect(clickBp);
        clickBp.connect(clickEnv);
        clickEnv.connect(voiceOut);
        clickNoise.start(time);
        clickNoise.stop(stopClick);
        break;
      }

      case 'snare':
      case 'acousticSnare': {
        const isAcoustic = track.type === 'acousticSnare';
        const dur = isAcoustic ? 0.22 : 0.19;

        // Snare drum shell body (dual modal tone)
        const shell1 = ctx.createOscillator();
        const shell2 = ctx.createOscillator();
        const shellEnv = ctx.createGain();
        shell1.type = 'triangle';
        shell2.type = 'sine';
        shell1.frequency.setValueAtTime(clampHz((isAcoustic ? 210 : 228) * pitchRatio, 90, 920), time);
        shell1.frequency.exponentialRampToValueAtTime(clampHz((isAcoustic ? 128 : 112) * pitchRatio, 60, 480), time + 0.065);
        shell2.frequency.setValueAtTime(clampHz((isAcoustic ? 320 : 340) * pitchRatio, 130, 1200), time);
        const stopShell = applyClickFreeAD(shellEnv.gain, 0.68, time, 0.002, 0.11);
        shell1.connect(shellEnv);
        shell2.connect(shellEnv);
        shellEnv.connect(voiceOut);
        shell1.start(time);
        shell2.start(time);
        shell1.stop(stopShell);
        shell2.stop(stopShell);

        // Crisp snare wires (sculpted HP + presence peak, zero harsh fuzz)
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(clampHz((isAcoustic ? 1150 : 1450) * pitchRatio, 450, 6200), time);
        const pres = ctx.createBiquadFilter();
        pres.type = 'peaking';
        pres.frequency.setValueAtTime(clampHz(2900 * pitchRatio, 900, 9000), time);
        pres.gain.value = 3.5;
        const nEnv = ctx.createGain();
        const stopNoise = applyClickFreeAD(nEnv.gain, 0.78, time, 0.002, dur);
        noise.connect(hp);
        hp.connect(pres);
        pres.connect(nEnv);
        nEnv.connect(voiceOut);
        noise.start(time);
        noise.stop(stopNoise);
        break;
      }

      case 'clap': {
        // Layered studio handclap: 4 soft-ramped micro-slaps + warm stereo body
        [0, 0.009, 0.018, 0.026].forEach((offset, idx) => {
          const noise = ctx.createBufferSource();
          noise.buffer = noiseBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(clampHz((idx === 3 ? 1380 : 1750) * pitchRatio, 520, 6500), time + offset);
          bp.Q.setValueAtTime(idx === 3 ? 0.85 : 1.35, time + offset);
          const env = ctx.createGain();
          const tail = idx === 3 ? 0.19 : 0.026;
          const stopAt = applyClickFreeAD(env.gain, idx === 3 ? 0.74 : 0.6, time + offset, 0.002, tail);
          noise.connect(bp);
          bp.connect(env);
          env.connect(voiceOut);
          noise.start(time + offset);
          noise.stop(stopAt);
        });
        break;
      }

      case 'snap': {
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(2900 * pitchRatio, 900, 10500), time);
        bp.Q.setValueAtTime(2.4, time);
        const env = ctx.createGain();
        const stopN = applyClickFreeAD(env.gain, 0.82, time, 0.002, 0.068);
        noise.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        noise.start(time);
        noise.stop(stopN);

        const pop = ctx.createOscillator();
        const pEnv = ctx.createGain();
        pop.type = 'sine';
        pop.frequency.setValueAtTime(clampHz(980 * pitchRatio, 320, 3800), time);
        pop.frequency.exponentialRampToValueAtTime(clampHz(440 * pitchRatio, 160, 1700), time + 0.025);
        const stopP = applyClickFreeAD(pEnv.gain, 0.38, time, 0.002, 0.032);
        pop.connect(pEnv);
        pEnv.connect(voiceOut);
        pop.start(time);
        pop.stop(stopP);
        break;
      }

      case 'rimshot': {
        const wood = ctx.createOscillator();
        const ring = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        wood.type = 'triangle';
        wood.frequency.setValueAtTime(clampHz(460 * pitchRatio, 160, 2400), time);
        wood.frequency.exponentialRampToValueAtTime(clampHz(220 * pitchRatio, 95, 1100), time + 0.028);
        ring.type = 'sine';
        ring.frequency.setValueAtTime(clampHz(1580 * pitchRatio, 500, 6200), time);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(1450 * pitchRatio, 550, 6500), time);
        bp.Q.setValueAtTime(2.2, time);
        const stopAt = applyClickFreeAD(env.gain, 0.78, time, 0.0015, 0.06);
        wood.connect(env);
        ring.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        wood.start(time);
        ring.start(time);
        wood.stop(stopAt);
        ring.stop(stopAt);

        const stick = ctx.createBufferSource();
        stick.buffer = noiseBuf;
        const sBp = ctx.createBiquadFilter();
        sBp.type = 'bandpass';
        sBp.frequency.setValueAtTime(clampHz(2600 * pitchRatio, 850, 9000), time);
        const sEnv = ctx.createGain();
        const stopS = applyClickFreeAD(sEnv.gain, 0.34, time, 0.001, 0.02);
        stick.connect(sBp);
        sBp.connect(sEnv);
        sEnv.connect(voiceOut);
        stick.start(time);
        stick.stop(stopS);
        break;
      }

      case 'chat':
      case 'ohat':
      case 'crash':
      case 'splashCymbal':
      case 'chinaCymbal': {
        const isClosed = track.type === 'chat';
        const isOpen = track.type === 'ohat';
        const isCrash = track.type === 'crash';
        const isChina = track.type === 'chinaCymbal';
        const src = ctx.createBufferSource();
        src.buffer = metalBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = isCrash ? 'highpass' : 'bandpass';
        const baseCutoff = isClosed ? 8200 : isOpen ? 6800 : isCrash ? 3800 : isChina ? 4400 : 7400;
        bp.frequency.setValueAtTime(clampHz(baseCutoff * pitchRatio, 1400, 14500), time);
        bp.Q.setValueAtTime(isChina ? 2.1 : isClosed ? 0.85 : 0.75, time);
        const env = ctx.createGain();
        const dur = isCrash ? 1.1 : isChina ? 0.65 : isSplashDur(track.type) ? 0.38 : isOpen ? 0.25 : 0.055;
        const peak = isClosed ? 0.56 : isOpen ? 0.52 : isCrash ? 0.58 : 0.48;
        const stopAt = applyClickFreeAD(env.gain, peak, time, 0.002, dur);
        src.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        src.start(time);
        src.stop(stopAt);
        break;
      }

      case 'ride': {
        const src = ctx.createBufferSource();
        src.buffer = metalBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(clampHz(6200 * pitchRatio, 1900, 13800), time);
        const nEnv = ctx.createGain();
        const stopN = applyClickFreeAD(nEnv.gain, 0.36, time, 0.002, 0.45);
        src.connect(hp);
        hp.connect(nEnv);
        nEnv.connect(voiceOut);
        src.start(time);
        src.stop(stopN);

        const bell = ctx.createOscillator();
        const bEnv = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(clampHz(freq * 3.1, 600, 8800), time);
        const stopB = applyClickFreeAD(bEnv.gain, 0.22, time, 0.002, 0.38);
        bell.connect(bEnv);
        bEnv.connect(voiceOut);
        bell.start(time);
        bell.stop(stopB);
        break;
      }

      case 'perc': {
        // Warm woody Afro-Bounce clave / rim percussion (zero toy laser sweep!)
        const body = ctx.createOscillator();
        const harm = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        body.type = 'sine';
        harm.type = 'triangle';
        body.frequency.setValueAtTime(clampHz(freq * 1.06, 180, 2600), time);
        body.frequency.exponentialRampToValueAtTime(clampHz(freq * 0.96, 160, 2200), time + 0.025);
        harm.frequency.setValueAtTime(clampHz(freq * 2.12, 320, 5200), time);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(freq * 1.4, 300, 4800), time);
        bp.Q.setValueAtTime(2.6, time);
        const hGain = ctx.createGain();
        hGain.gain.setValueAtTime(0.24, time);
        const stopAt = applyClickFreeAD(env.gain, 0.68, time, 0.002, 0.072);
        body.connect(env);
        harm.connect(hGain);
        hGain.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        body.start(time);
        harm.start(time);
        body.stop(stopAt);
        harm.stop(stopAt);

        const tap = ctx.createBufferSource();
        tap.buffer = noiseBuf;
        const tBp = ctx.createBiquadFilter();
        tBp.type = 'bandpass';
        tBp.frequency.setValueAtTime(clampHz(2200 * pitchRatio, 800, 7500), time);
        tBp.Q.setValueAtTime(2.4, time);
        const tEnv = ctx.createGain();
        const stopT = applyClickFreeAD(tEnv.gain, 0.25, time, 0.001, 0.018);
        tap.connect(tBp);
        tBp.connect(tEnv);
        tEnv.connect(voiceOut);
        tap.start(time);
        tap.stop(stopT);
        break;
      }

      case 'tom808': {
        // Woody Amapiano log drum / tuned 808 tom
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        const overEnv = ctx.createGain();
        const targetHz = clampHz(freq, 65, 520);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(targetHz * 2.1, time);
        osc.frequency.exponentialRampToValueAtTime(targetHz, time + 0.036);
        osc.frequency.exponentialRampToValueAtTime(targetHz * 0.9, time + 0.26);
        over.type = 'triangle';
        over.frequency.setValueAtTime(targetHz * 3.05, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(clampHz(targetHz * 4.5, 420, 2600), time);
        const stopO = applyClickFreeAD(overEnv.gain, 0.36, time, 0.002, 0.042);
        const stopE = applyClickFreeAD(env.gain, 0.94, time, 0.002, 0.29);
        over.connect(overEnv);
        overEnv.connect(lp);
        osc.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        over.start(time);
        osc.stop(stopE);
        over.stop(stopO);
        break;
      }

      case 'cowbell': {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc1.type = 'square';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(clampHz(freq * 1.22, 220, 3200), time);
        osc2.frequency.setValueAtTime(clampHz(freq * 1.83, 330, 4800), time);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(1450 * pitchRatio, 520, 5600), time);
        bp.Q.setValueAtTime(2.8, time);
        const stopAt = applyClickFreeAD(env.gain, 0.62, time, 0.002, 0.22);
        osc1.connect(bp);
        osc2.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        osc1.start(time);
        osc2.start(time);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        break;
      }

      case 'shaker':
      case 'tambourine': {
        const isTamb = track.type === 'tambourine';
        const src = ctx.createBufferSource();
        src.buffer = isTamb ? metalBuf : noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz((isTamb ? 8400 : 5800) * pitchRatio, 1800, 14500), time);
        bp.Q.setValueAtTime(isTamb ? 1.1 : 1.5, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, isTamb ? 0.52 : 0.44, time, 0.012, isTamb ? 0.14 : 0.075);
        src.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        src.start(time);
        src.stop(stopAt);
        break;
      }

      case 'conga':
      case 'bongo': {
        const isBongo = track.type === 'bongo';
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const dur = isBongo ? 0.14 : 0.26;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(clampHz(freq * (isBongo ? 1.48 : 1.28), 90, 980), time);
        osc.frequency.exponentialRampToValueAtTime(clampHz(freq, 70, 720), time + 0.042);
        const stopAt = applyClickFreeAD(env.gain, 0.88, time, 0.002, dur);
        osc.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        osc.stop(stopAt);

        const skin = ctx.createBufferSource();
        skin.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(1350 * pitchRatio, 480, 4800), time);
        const sEnv = ctx.createGain();
        const stopS = applyClickFreeAD(sEnv.gain, 0.26, time, 0.001, 0.022);
        skin.connect(bp);
        bp.connect(sEnv);
        sEnv.connect(voiceOut);
        skin.start(time);
        skin.stop(stopS);
        break;
      }

      case 'woodblock': {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(clampHz(freq * 1.32, 220, 4200), time);
        osc.frequency.exponentialRampToValueAtTime(clampHz(freq, 180, 3200), time + 0.015);
        const stopAt = applyClickFreeAD(env.gain, 0.72, time, 0.002, 0.068);
        osc.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        osc.stop(stopAt);
        break;
      }

      case 'trianglePerc': {
        const ratios = [1, 2.75, 4.07];
        ratios.forEach((r) => {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(clampHz(freq * r, 220, 14000), time);
          const stopAt = applyClickFreeAD(env.gain, 0.18 / r, time, 0.002, 0.55);
          osc.connect(env);
          env.connect(voiceOut);
          osc.start(time);
          osc.stop(stopAt);
        });
        break;
      }

      case 'guiro': {
        [0, 0.024, 0.048, 0.072].forEach((offset) => {
          const noise = ctx.createBufferSource();
          noise.buffer = noiseBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(clampHz(3400 * pitchRatio, 1000, 11000), time + offset);
          bp.Q.setValueAtTime(3.2, time + offset);
          const env = ctx.createGain();
          const stopAt = applyClickFreeAD(env.gain, 0.4, time + offset, 0.002, 0.024);
          noise.connect(bp);
          bp.connect(env);
          env.connect(voiceOut);
          noise.start(time + offset);
          noise.stop(stopAt);
        });
        break;
      }

      case 'drumKit': {
        const n = stepObj.note ?? 36;
        if (n === 36 || n === 37) {
          const isSub = n === 37;
          const osc = ctx.createOscillator();
          const shaper = ctx.createWaveShaper();
          shaper.curve = this.getBassCurve(0.24);
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(isSub ? 124 : 168, time);
          osc.frequency.exponentialRampToValueAtTime(isSub ? 40 : 48, time + (isSub ? 0.16 : 0.1));
          const stopAt = applyClickFreeAD(env.gain, 0.96, time, 0.002, isSub ? 0.38 : 0.28);
          osc.connect(shaper);
          shaper.connect(env);
          env.connect(voiceOut);
          osc.start(time);
          osc.stop(stopAt);

          const click = ctx.createBufferSource();
          click.buffer = noiseBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1500, time);
          const cEnv = ctx.createGain();
          const stopC = applyClickFreeAD(cEnv.gain, 0.26, time, 0.001, 0.016);
          click.connect(bp);
          bp.connect(cEnv);
          cEnv.connect(voiceOut);
          click.start(time);
          click.stop(stopC);
        } else if (n === 38 || n === 39 || n === 40) {
          if (n === 39) {
            [0, 0.01, 0.02].forEach((off, idx) => {
              const noise = ctx.createBufferSource();
              noise.buffer = noiseBuf;
              const bp = ctx.createBiquadFilter();
              bp.type = 'bandpass';
              bp.frequency.setValueAtTime(1560, time + off);
              bp.Q.setValueAtTime(1.1, time + off);
              const env = ctx.createGain();
              const stopAt = applyClickFreeAD(env.gain, 0.72, time + off, 0.002, idx === 2 ? 0.18 : 0.026);
              noise.connect(bp);
              bp.connect(env);
              env.connect(voiceOut);
              noise.start(time + off);
              noise.stop(stopAt);
            });
          } else if (n === 40) {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(480, time);
            osc.frequency.exponentialRampToValueAtTime(220, time + 0.032);
            const stopAt = applyClickFreeAD(env.gain, 0.78, time, 0.002, 0.058);
            osc.connect(env);
            env.connect(voiceOut);
            osc.start(time);
            osc.stop(stopAt);
          } else {
            const noise = ctx.createBufferSource();
            noise.buffer = noiseBuf;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(1400, time);
            const nEnv = ctx.createGain();
            const stopN = applyClickFreeAD(nEnv.gain, 0.68, time, 0.002, 0.17);
            noise.connect(hp);
            hp.connect(nEnv);
            nEnv.connect(voiceOut);
            noise.start(time);
            noise.stop(stopN);

            const body = ctx.createOscillator();
            const bEnv = ctx.createGain();
            body.type = 'triangle';
            body.frequency.setValueAtTime(215, time);
            body.frequency.exponentialRampToValueAtTime(118, time + 0.07);
            const stopB = applyClickFreeAD(bEnv.gain, 0.58, time, 0.002, 0.11);
            body.connect(bEnv);
            bEnv.connect(voiceOut);
            body.start(time);
            body.stop(stopB);
          }
        } else if (n === 41 || n === 43 || n === 45 || n === 47) {
          const startF = n === 41 ? 108 : n === 43 ? 142 : n === 45 ? 186 : 248;
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(startF, time);
          osc.frequency.exponentialRampToValueAtTime(startF * 0.54, time + 0.21);
          const stopAt = applyClickFreeAD(env.gain, 0.88, time, 0.002, 0.29);
          osc.connect(env);
          env.connect(voiceOut);
          osc.start(time);
          osc.stop(stopAt);
        } else if (
          n === 42 ||
          n === 44 ||
          n === 46 ||
          n === 48 ||
          n === 49 ||
          n === 50 ||
          n === 51 ||
          n === 52 ||
          n === 53 ||
          n === 55
        ) {
          const isCrash = n === 48 || n === 52;
          const isSplash = n === 49;
          const isRide = n === 50 || n === 51;
          const isOpen = n === 46;
          const isPedal = n === 44;
          const isClosed = n === 42;
          const isTamb = n === 53;
          const isShaker = n === 55;

          // Choke open hi-hat cleanly when closed or pedal hat hits
          if (isClosed || isPedal) {
            const openHat = activeGraph.activeHatVoices.get(`${track.id}:open`);
            if (openHat && openHat.endTime > time) {
              try {
                openHat.chokeGain.gain.cancelScheduledValues(time);
                openHat.chokeGain.gain.setValueAtTime(1.0, time);
                openHat.chokeGain.gain.linearRampToValueAtTime(0, time + 0.012);
              } catch {
                // ignore
              }
            }
          }

          const src = ctx.createBufferSource();
          src.buffer = isShaker ? noiseBuf : metalBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = isTamb || isShaker || isSplash ? 'bandpass' : 'highpass';
          bp.frequency.setValueAtTime(
            isCrash ? 4200 : isSplash ? 7200 : isRide ? 6400 : isTamb ? 8600 : isShaker ? 5600 : isPedal ? 5200 : 7600,
            time
          );
          const dur = isCrash ? 0.95 : isRide ? 0.45 : isSplash ? 0.34 : isOpen ? 0.24 : isTamb ? 0.14 : isShaker ? 0.08 : isPedal ? 0.045 : 0.058;
          const env = ctx.createGain();
          const stopAt = applyClickFreeAD(env.gain, isCrash || isOpen ? 0.48 : 0.38, time, 0.002, dur);

          if (isOpen) {
            const choke = ctx.createGain();
            choke.gain.setValueAtTime(1.0, time);
            src.connect(bp);
            bp.connect(env);
            env.connect(choke);
            choke.connect(voiceOut);
            activeGraph.activeHatVoices.set(`${track.id}:open`, { chokeGain: choke, endTime: stopAt });
          } else {
            src.connect(bp);
            bp.connect(env);
            env.connect(voiceOut);
          }
          src.start(time);
          src.stop(stopAt);

          if (n === 50) {
            const bell = ctx.createOscillator();
            const bEnv = ctx.createGain();
            bell.type = 'sine';
            bell.frequency.setValueAtTime(1680, time);
            const stopB = applyClickFreeAD(bEnv.gain, 0.22, time, 0.002, 0.32);
            bell.connect(bEnv);
            bEnv.connect(voiceOut);
            bell.start(time);
            bell.stop(stopB);
          }
        } else if (n === 54) {
          const o1 = ctx.createOscillator();
          const o2 = ctx.createOscillator();
          const bp = ctx.createBiquadFilter();
          const env = ctx.createGain();
          o1.type = 'square';
          o2.type = 'square';
          o1.frequency.setValueAtTime(540, time);
          o2.frequency.setValueAtTime(810, time);
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1400, time);
          bp.Q.setValueAtTime(2.5, time);
          const stopAt = applyClickFreeAD(env.gain, 0.45, time, 0.002, 0.2);
          o1.connect(bp);
          o2.connect(bp);
          bp.connect(env);
          env.connect(voiceOut);
          o1.start(time);
          o2.start(time);
          o1.stop(stopAt);
          o2.stop(stopAt);
        } else {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = n % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(clampHz(freq * 1.25, 110, 3200), time);
          osc.frequency.exponentialRampToValueAtTime(clampHz(freq * 0.9, 90, 2400), time + 0.05);
          const stopAt = applyClickFreeAD(env.gain, 0.72, time, 0.002, 0.16);
          osc.connect(env);
          env.connect(voiceOut);
          osc.start(time);
          osc.stop(stopAt);
        }
        break;
      }

      case 'tomHigh':
      case 'tomMid':
      case 'tomFloor': {
        const homeStart = track.type === 'tomHigh' ? 250 : track.type === 'tomMid' ? 175 : 118;
        const startFreq = clampHz(homeStart * pitchRatio, 65, 920);
        const endFreq = startFreq * 0.5;
        const dur = track.type === 'tomFloor' ? 0.36 : 0.24;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startFreq, time);
        osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.65);
        const stopAt = applyClickFreeAD(env.gain, 0.88, time, 0.002, dur);
        osc.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        osc.stop(stopAt);
        break;
      }

      case 'timpani': {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const env = ctx.createGain();
        const baseF = clampHz(freq, 52, 420);
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(baseF * 1.16, time);
        osc.frequency.exponentialRampToValueAtTime(baseF, time + 0.08);
        over.frequency.setValueAtTime(baseF * 1.5, time);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.24, time);
        const stopAt = applyClickFreeAD(env.gain, 0.86, time, 0.008, 0.82);
        osc.connect(env);
        over.connect(og);
        og.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        over.start(time);
        osc.stop(stopAt);
        over.stop(stopAt);
        break;
      }

      case 'djembe':
      case 'tabla':
      case 'cajon': {
        const isDjembe = track.type === 'djembe';
        const isTabla = track.type === 'tabla';
        const isBass = isDjembe ? stepObj.note < 52 : stepObj.note < 54;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = track.type === 'cajon' ? 'triangle' : 'sine';
        if (isTabla) {
          const tFreq = clampHz(freq * 0.72, 95, 620);
          osc.frequency.setValueAtTime(tFreq * 0.84, time);
          osc.frequency.exponentialRampToValueAtTime(tFreq * 1.12, time + 0.045);
          osc.frequency.exponentialRampToValueAtTime(tFreq, time + 0.16);
        } else {
          osc.frequency.setValueAtTime(clampHz(freq * (isBass ? 1.35 : 1.55), 85, 980), time);
          osc.frequency.exponentialRampToValueAtTime(clampHz(freq * (isBass ? 0.6 : 0.76), 55, 560), time + 0.075);
        }
        const dur = isTabla ? 0.27 : isBass ? 0.24 : 0.14;
        const stopAt = applyClickFreeAD(env.gain, 0.86, time, 0.002, dur);
        osc.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        osc.stop(stopAt);

        if (!isBass || isDjembe) {
          const slap = ctx.createBufferSource();
          slap.buffer = noiseBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(clampHz(2100 * pitchRatio, 750, 7800), time);
          const sEnv = ctx.createGain();
          const stopS = applyClickFreeAD(sEnv.gain, isBass ? 0.18 : 0.34, time, 0.001, 0.055);
          slap.connect(bp);
          bp.connect(sEnv);
          sEnv.connect(voiceOut);
          slap.start(time);
          slap.stop(stopS);
        }
        break;
      }

      // ==================== BASS & SUB (14 STUDIO-GRADE ENGINES) ====================
      case 'sub808':
      case 'glide808':
      case 'cleanSub':
      case 'bass808Dist': {
        const isGlide = track.type === 'glide808';
        const isClean = track.type === 'cleanSub';
        const isDist = track.type === 'bass808Dist';
        const dur = Math.max(0.42, stepDuration * 3.5);

        // Fundamental pure sub + controlled 2nd harmonic summed inside [-0.9, 0.9] before WaveShaper
        const subOsc = ctx.createOscillator();
        const warmOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        const warmGain = ctx.createGain();
        const shaper = ctx.createWaveShaper();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        subOsc.type = 'sine';
        warmOsc.type = isDist ? 'sawtooth' : 'triangle';

        const attackRatio = isGlide ? 1.55 : isClean ? 1.12 : 1.45;
        const glideSec = isGlide ? 0.11 : 0.042;
        subOsc.frequency.setValueAtTime(safeSubFreq * attackRatio, time);
        subOsc.frequency.exponentialRampToValueAtTime(safeSubFreq, time + glideSec);
        warmOsc.frequency.setValueAtTime(safeSubFreq * 2 * attackRatio, time);
        warmOsc.frequency.exponentialRampToValueAtTime(safeSubFreq * 2, time + glideSec);

        subGain.gain.setValueAtTime(0.68, time);
        warmGain.gain.setValueAtTime(isClean ? 0.12 : isDist ? 0.24 : 0.18, time);
        shaper.curve = this.getBassCurve(isDist ? 0.65 : isClean ? 0.14 : 0.32);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isDist ? 980 : isClean ? 320 : 540, time);
        lp.frequency.exponentialRampToValueAtTime(isDist ? 320 : 190, time + dur * 0.85);

        const stopAt = applyClickFreeAD(env.gain, 0.92, time, 0.004, dur, 0.55);
        setBassChokeWindow(stopAt);

        subOsc.connect(subGain);
        subGain.connect(shaper);
        warmOsc.connect(warmGain);
        warmGain.connect(shaper);
        shaper.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);

        subOsc.start(time);
        warmOsc.start(time);
        subOsc.stop(stopAt);
        warmOsc.stop(stopAt);

        // Tight punch click transient so 808 hits punch through the mix
        if (!isClean) {
          const thump = ctx.createBufferSource();
          thump.buffer = noiseBuf;
          const tBp = ctx.createBiquadFilter();
          tBp.type = 'bandpass';
          tBp.frequency.setValueAtTime(760, time);
          tBp.Q.setValueAtTime(1.4, time);
          const tEnv = ctx.createGain();
          const stopT = applyClickFreeAD(tEnv.gain, 0.19, time, 0.001, 0.016);
          thump.connect(tBp);
          tBp.connect(tEnv);
          tEnv.connect(voiceOut);
          thump.start(time);
          thump.stop(stopT);
        }
        break;
      }

      case 'pickedBass':
      case 'slapBass':
      case 'uprightBass':
      case 'fretlessBass': {
        const isSlap = track.type === 'slapBass';
        const isUpright = track.type === 'uprightBass';
        const isFretless = track.type === 'fretlessBass';
        const dur = Math.max(0.32, stepDuration * (isUpright || isFretless ? 3.0 : 2.3));

        // 1. Fat Phase-Locked Sub Fundamental (headroom-safe into shaper)
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = 'sine';
        const startRatio = isFretless ? 0.955 : isUpright ? 1.04 : 1.01;
        subOsc.frequency.setValueAtTime(safeSubFreq * startRatio, time);
        subOsc.frequency.exponentialRampToValueAtTime(safeSubFreq, time + (isFretless ? 0.055 : 0.025));
        subGain.gain.setValueAtTime(0.62, time);

        // 2. Sculpted Warm Harmonic String Body (filtered smoothly, zero buzz)
        const stringOsc = ctx.createOscillator();
        stringOsc.type = isUpright || track.type === 'pickedBass' ? 'triangle' : 'sawtooth';
        stringOsc.frequency.setValueAtTime(safeSubFreq * startRatio, time);
        stringOsc.frequency.exponentialRampToValueAtTime(safeSubFreq, time + (isFretless ? 0.055 : 0.025));

        if (isFretless) {
          const vib = ctx.createOscillator();
          const vg = ctx.createGain();
          vib.type = 'sine';
          vib.frequency.setValueAtTime(4.8, time);
          vg.gain.setValueAtTime(0.001, time);
          vg.gain.linearRampToValueAtTime(safeSubFreq * 0.011, time + 0.08);
          vib.connect(vg);
          vg.connect(subOsc.frequency);
          vg.connect(stringOsc.frequency);
          vib.start(time);
          vib.stop(time + dur + 0.04);
        }

        const strGain = ctx.createGain();
        strGain.gain.setValueAtTime(isUpright ? 0.34 : isSlap ? 0.36 : 0.32, time);

        const bassLp = ctx.createBiquadFilter();
        bassLp.type = 'lowpass';
        bassLp.Q.setValueAtTime(isSlap ? 2.1 : 1.1, time);
        const startCutoff = isSlap ? 2200 : isUpright ? 620 : isFretless ? 880 : 1080;
        const endCutoff = isSlap ? 340 : isUpright ? 220 : 250;
        bassLp.frequency.setValueAtTime(startCutoff, time);
        bassLp.frequency.exponentialRampToValueAtTime(endCutoff, time + Math.min(dur * 0.72, 0.16));

        const shaper = ctx.createWaveShaper();
        shaper.curve = this.getBassCurve(isSlap ? 0.28 : 0.16);

        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, 0.88, time, 0.004, dur, 0.42);
        setBassChokeWindow(stopAt);

        subOsc.connect(subGain);
        subGain.connect(shaper);
        stringOsc.connect(strGain);
        strGain.connect(bassLp);
        bassLp.connect(shaper);
        shaper.connect(env);
        env.connect(voiceOut);

        subOsc.start(time);
        stringOsc.start(time);
        subOsc.stop(stopAt);
        stringOsc.stop(stopAt);

        // Subtle finger/pick pluck transient
        if (isSlap || track.type === 'pickedBass') {
          const pick = ctx.createBufferSource();
          pick.buffer = noiseBuf;
          const pBp = ctx.createBiquadFilter();
          pBp.type = 'bandpass';
          pBp.frequency.setValueAtTime(isSlap ? 2000 : 1250, time);
          pBp.Q.setValueAtTime(1.5, time);
          const pEnv = ctx.createGain();
          const stopP = applyClickFreeAD(pEnv.gain, isSlap ? 0.24 : 0.14, time, 0.001, 0.014);
          pick.connect(pBp);
          pBp.connect(pEnv);
          pEnv.connect(voiceOut);
          pick.start(time);
          pick.stop(stopP);
        }
        break;
      }

      case 'reeseBass':
      case 'synthBass':
      case 'wobbleBass': {
        const isReese = track.type === 'reeseBass';
        const isWobble = track.type === 'wobbleBass';
        const dur = Math.max(0.28, stepDuration * (isReese || isWobble ? 4.0 : 1.9));

        const subOsc = ctx.createOscillator();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        subOsc.type = 'sine';
        osc1.type = 'sawtooth';
        osc2.type = isReese ? 'sawtooth' : 'square';

        subOsc.frequency.setValueAtTime(safeSubFreq, time);
        osc1.frequency.setValueAtTime(safeSubFreq, time);
        osc2.frequency.setValueAtTime(isReese || isWobble ? safeSubFreq : safeSubFreq * 0.5, time);
        osc1.detune.setValueAtTime(isReese ? -12 : -5, time);
        osc2.detune.setValueAtTime(isReese ? 12 : 5, time);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(isWobble ? 5.2 : isReese ? 2.2 : 2.6, time);
        lp.frequency.setValueAtTime(isWobble ? 580 : isReese ? 920 : 1850, time);
        if (!isWobble) {
          lp.frequency.exponentialRampToValueAtTime(isReese ? 340 : 320, time + Math.min(dur * 0.8, 0.24));
        } else {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(5.5, time);
          lfoGain.gain.setValueAtTime(420, time);
          lfo.connect(lfoGain);
          lfoGain.connect(lp.frequency);
          lfo.start(time);
          lfo.stop(time + dur + 0.04);
        }

        const topMix = ctx.createGain();
        topMix.gain.setValueAtTime(0.55, time);
        const subMix = ctx.createGain();
        subMix.gain.setValueAtTime(0.68, time);

        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, 0.88, time, 0.008, dur, 0.58);
        setBassChokeWindow(stopAt);

        osc1.connect(topMix);
        osc2.connect(topMix);
        topMix.connect(lp);
        lp.connect(env);
        subOsc.connect(subMix);
        subMix.connect(env);
        env.connect(voiceOut);

        subOsc.start(time);
        osc1.start(time);
        osc2.start(time);
        subOsc.stop(stopAt);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        break;
      }

      case 'acidBass': {
        const dur = Math.max(0.22, stepDuration * 1.8);
        const subOsc = ctx.createOscillator();
        const sawOsc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        subOsc.type = 'sine';
        sawOsc.type = 'sawtooth';
        subOsc.frequency.setValueAtTime(safeSubFreq, time);
        sawOsc.frequency.setValueAtTime(safeSubFreq, time);
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(7.5, time);
        lp.frequency.setValueAtTime(clampHz(safeSubFreq * 7.5, 420, 4800), time);
        lp.frequency.exponentialRampToValueAtTime(clampHz(safeSubFreq * 1.9, 160, 1200), time + dur * 0.8);
        const subG = ctx.createGain();
        subG.gain.setValueAtTime(0.5, time);
        const stopAt = applyClickFreeAD(env.gain, 0.82, time, 0.004, dur);
        setBassChokeWindow(stopAt);
        sawOsc.connect(lp);
        lp.connect(env);
        subOsc.connect(subG);
        subG.connect(env);
        env.connect(voiceOut);
        sawOsc.start(time);
        subOsc.start(time);
        sawOsc.stop(stopAt);
        subOsc.stop(stopAt);
        break;
      }

      case 'fmBass': {
        const dur = Math.max(0.24, stepDuration * 2.0);
        const carrier = ctx.createOscillator();
        const mod = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const modGain = ctx.createGain();
        const env = ctx.createGain();
        carrier.type = 'sine';
        mod.type = 'sine';
        sub.type = 'sine';
        carrier.frequency.setValueAtTime(safeSubFreq, time);
        sub.frequency.setValueAtTime(safeSubFreq, time);
        mod.frequency.setValueAtTime(safeSubFreq * 2, time);
        modGain.gain.setValueAtTime(safeSubFreq * 2.4, time);
        modGain.gain.exponentialRampToValueAtTime(8, time + 0.13);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.45, time);
        const stopAt = applyClickFreeAD(env.gain, 0.86, time, 0.004, dur);
        setBassChokeWindow(stopAt);
        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(env);
        sub.connect(sg);
        sg.connect(env);
        env.connect(voiceOut);
        carrier.start(time);
        mod.start(time);
        sub.start(time);
        carrier.stop(stopAt);
        mod.stop(stopAt);
        sub.stop(stopAt);
        break;
      }

      case 'tubaBass': {
        const dur = Math.max(0.36, stepDuration * 2.8);
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        sub.type = 'sine';
        osc.frequency.setValueAtTime(safeSubFreq, time);
        sub.frequency.setValueAtTime(safeSubFreq, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(780, time);
        lp.frequency.exponentialRampToValueAtTime(280, time + dur);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.6, time);
        const stopAt = applyClickFreeAD(env.gain, 0.84, time, 0.036, dur, 0.5);
        setBassChokeWindow(stopAt);
        osc.connect(lp);
        lp.connect(env);
        sub.connect(sg);
        sg.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        sub.start(time);
        osc.stop(stopAt);
        sub.stop(stopAt);
        break;
      }

      // ==================== WOODWINDS: FLUTE & PAN FLUTE (SILKY BREATH + DELAYED VIBRATO) ====================
      case 'flute':
      case 'panFlute': {
        const isPan = track.type === 'panFlute';
        const dur = Math.max(0.42, stepDuration * 3.2);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        const bodyLp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        // Pure woody flute fundamental + gentle sine 2nd harmonic (zero reedy square buzz)
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq * 0.992, time);
        osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.042);
        osc2.frequency.setValueAtTime(freq * 2, time);

        // Delayed expressive vibrato (0 -> gentle vibrato after 110ms, zero siren wobble!)
        vib.type = 'sine';
        vib.frequency.setValueAtTime(5.0, time);
        vibGain.gain.setValueAtTime(0.001, time);
        vibGain.gain.linearRampToValueAtTime(freq * 0.0075, time + 0.16);
        vib.connect(vibGain);
        vibGain.connect(osc1.frequency);

        const o2g = ctx.createGain();
        o2g.gain.setValueAtTime(isPan ? 0.08 : 0.11, time);

        bodyLp.type = 'lowpass';
        bodyLp.frequency.setValueAtTime(clampHz(freq * 2.5, 1100, 3400), time);

        const stopAt = applyClickFreeAD(env.gain, 0.56, time, 0.032, dur, 0.62);
        osc1.connect(bodyLp);
        osc2.connect(o2g);
        o2g.connect(bodyLp);
        bodyLp.connect(env);
        env.connect(voiceOut);
        osc1.start(time);
        osc2.start(time);
        vib.start(time);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        vib.stop(stopAt);

        // Natural silky air-chime breath layer on attack
        const breath = ctx.createBufferSource();
        breath.buffer = noiseBuf;
        const bBp = ctx.createBiquadFilter();
        bBp.type = 'bandpass';
        bBp.frequency.setValueAtTime(clampHz(freq * 2.1, 700, 5000), time);
        bBp.Q.setValueAtTime(isPan ? 2.6 : 3.4, time);
        const bEnv = ctx.createGain();
        const stopBr = applyClickFreeAD(bEnv.gain, isPan ? 0.18 : 0.12, time, 0.014, 0.13);
        breath.connect(bBp);
        bBp.connect(bEnv);
        bEnv.connect(voiceOut);
        breath.start(time);
        breath.stop(stopBr);
        break;
      }

      // ==================== PIANOS, KEYS & ORGANS ====================
      case 'grandPiano':
      case 'uprightPiano':
      case 'classicKeyboard': {
        const isGrand = track.type === 'grandPiano';
        const isUpright = track.type === 'uprightPiano';
        const dur = Math.max(isGrand || isUpright ? 0.56 : 0.38, stepDuration * 3.8);

        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const o3 = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        o1.type = 'triangle';
        o2.type = 'sine';
        o3.type = isGrand ? 'sine' : 'triangle';
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(freq * 2.002, time);
        o3.frequency.setValueAtTime(freq * 3.004, time);

        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.36, time);
        const g3 = ctx.createGain();
        g3.gain.setValueAtTime(isUpright ? 0.12 : 0.18, time);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(clampHz(freq * (isUpright ? 4.2 : 6.0), 1100, 6800), time);
        lp.frequency.exponentialRampToValueAtTime(clampHz(freq * 1.9, 460, 2200), time + dur * 0.8);

        const stopAt = applyClickFreeAD(env.gain, 0.78, time, 0.006, dur, 0.38);
        o1.connect(lp);
        o2.connect(g2);
        g2.connect(lp);
        o3.connect(g3);
        g3.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        o1.start(time);
        o2.start(time);
        o3.start(time);
        o1.stop(stopAt);
        o2.stop(stopAt);
        o3.stop(stopAt);

        // Soft felt hammer thump
        const hammer = ctx.createBufferSource();
        hammer.buffer = noiseBuf;
        const hBp = ctx.createBiquadFilter();
        hBp.type = 'bandpass';
        hBp.frequency.setValueAtTime(isUpright ? 950 : 1450, time);
        hBp.Q.setValueAtTime(1.6, time);
        const hEnv = ctx.createGain();
        const stopH = applyClickFreeAD(hEnv.gain, 0.14, time, 0.001, 0.015);
        hammer.connect(hBp);
        hBp.connect(hEnv);
        hEnv.connect(voiceOut);
        hammer.start(time);
        hammer.stop(stopH);
        break;
      }

      case 'epiano': {
        const dur = Math.max(0.45, stepDuration * 3.2);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const tine = ctx.createOscillator();
        const tineEnv = ctx.createGain();
        const env = ctx.createGain();
        o1.type = 'sine';
        o2.type = 'triangle';
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(freq, time);
        o2.detune.setValueAtTime(6, time);
        tine.type = 'sine';
        tine.frequency.setValueAtTime(clampHz(freq * 4, 240, 9600), time);
        const o2g = ctx.createGain();
        o2g.gain.setValueAtTime(0.28, time);
        const stopTine = applyClickFreeAD(tineEnv.gain, 0.2, time, 0.002, 0.075);
        const stopAt = applyClickFreeAD(env.gain, 0.76, time, 0.006, dur, 0.42);
        tine.connect(tineEnv);
        tineEnv.connect(env);
        o1.connect(env);
        o2.connect(o2g);
        o2g.connect(env);
        env.connect(voiceOut);
        o1.start(time);
        o2.start(time);
        tine.start(time);
        o1.stop(stopAt);
        o2.stop(stopAt);
        tine.stop(stopTine);
        break;
      }

      case 'clavinet':
      case 'harpsichord': {
        const isClav = track.type === 'clavinet';
        const dur = Math.max(0.2, stepDuration * (isClav ? 1.5 : 2.4));
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        o1.type = isClav ? 'square' : 'sawtooth';
        o2.type = 'sawtooth';
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(freq * 2, time);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.28, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(clampHz(freq * 6.5, 1400, 6200), time);
        lp.frequency.exponentialRampToValueAtTime(clampHz(freq * 2.2, 600, 2600), time + dur * 0.8);
        const stopAt = applyClickFreeAD(env.gain, 0.62, time, 0.003, dur);
        o1.connect(lp);
        o2.connect(g2);
        g2.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        o1.start(time);
        o2.start(time);
        o1.stop(stopAt);
        o2.stop(stopAt);
        break;
      }

      case 'organ':
      case 'pipeOrgan':
      case 'accordion': {
        const isPipe = track.type === 'pipeOrgan';
        const isAcc = track.type === 'accordion';
        const dur = Math.max(0.45, stepDuration * (isPipe ? 6.5 : 3.5));
        const ratios = isAcc ? [0.995, 1, 1.005] : isPipe ? [0.5, 1, 2, 3] : [0.5, 1, 1.5, 2];
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isAcc ? 3600 : 4400, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, 0.44, time, isPipe ? 0.045 : 0.025, dur, 0.72);
        lp.connect(env);
        env.connect(voiceOut);
        ratios.forEach((r) => {
          const osc = ctx.createOscillator();
          osc.type = isAcc ? 'sawtooth' : 'sine';
          osc.frequency.setValueAtTime(clampHz(freq * r, 45, 9000), time);
          osc.connect(lp);
          osc.start(time);
          osc.stop(stopAt);
        });
        break;
      }

      case 'celesta':
      case 'musicBox': {
        const dur = Math.max(0.55, stepDuration * 4.2);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const og = ctx.createGain();
        const env = ctx.createGain();
        o1.type = 'sine';
        o2.type = 'sine';
        o1.frequency.setValueAtTime(freq, time);
        o2.frequency.setValueAtTime(clampHz(freq * 3.0, 260, 12000), time);
        og.gain.setValueAtTime(0.18, time);
        const stopAt = applyClickFreeAD(env.gain, 0.68, time, 0.004, dur);
        o1.connect(env);
        o2.connect(og);
        og.connect(env);
        env.connect(voiceOut);
        o1.start(time);
        o2.start(time);
        o1.stop(stopAt);
        o2.stop(stopAt);
        break;
      }

      // ==================== VIOLIN, STRINGS, PADS, CHOIR ====================
      case 'violin':
      case 'electricViolin':
      case 'viola':
      case 'cello': {
        const isElec = track.type === 'electricViolin';
        const isCello = track.type === 'cello';
        const isViola = track.type === 'viola';
        const baseF = isCello ? Math.max(65, freq) : freq;
        const dur = Math.max(isCello ? 0.9 : 0.65, stepDuration * (isCello ? 6.0 : 4.5));

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = isElec ? 'triangle' : 'sawtooth';
        osc1.frequency.setValueAtTime(baseF, time);
        osc2.frequency.setValueAtTime(baseF, time);
        osc2.detune.setValueAtTime(isElec ? 11 : 7, time);

        vib.type = 'sine';
        vib.frequency.setValueAtTime(isCello ? 4.8 : 5.5, time);
        vibGain.gain.setValueAtTime(0.001, time);
        vibGain.gain.linearRampToValueAtTime(baseF * 0.01, time + 0.14);
        vib.connect(vibGain);
        vibGain.connect(osc1.frequency);
        vibGain.connect(osc2.frequency);

        lp.type = 'lowpass';
        lp.Q.setValueAtTime(1.2, time);
        lp.frequency.setValueAtTime(isCello ? 920 : isViola ? 1650 : isElec ? 3600 : 2800, time);

        const o2g = ctx.createGain();
        o2g.gain.setValueAtTime(0.45, time);

        const stopAt = applyClickFreeAD(env.gain, 0.56, time, isCello ? 0.11 : 0.075, dur, 0.68);
        osc1.connect(lp);
        osc2.connect(o2g);
        o2g.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        osc1.start(time);
        osc2.start(time);
        vib.start(time);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        vib.stop(stopAt);
        break;
      }

      case 'strings':
      case 'pad':
      case 'choirPad': {
        const isChoir = track.type === 'choirPad';
        const intervals = [1, Math.pow(2, 3 / 12), Math.pow(2, 7 / 12)];
        const dur = Math.max(0.75, stepDuration * 6.0);
        const lp = ctx.createBiquadFilter();
        lp.type = isChoir ? 'bandpass' : 'lowpass';
        lp.frequency.setValueAtTime(isChoir ? 1150 : 2400, time);
        lp.Q.setValueAtTime(isChoir ? 1.8 : 0.9, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, isChoir ? 0.42 : 0.36, time, 0.14, dur, 0.72);
        lp.connect(env);
        env.connect(voiceOut);
        intervals.forEach((ratio, i) => {
          const osc = ctx.createOscillator();
          osc.type = i === 1 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * ratio, time);
          osc.detune.setValueAtTime((i - 1) * 9, time);
          osc.connect(lp);
          osc.start(time);
          osc.stop(stopAt);
        });
        break;
      }

      case 'pizzicato':
      case 'harp':
      case 'pluckSynth':
      case 'guitarPluck':
      case 'ukulele': {
        const isHarp = track.type === 'harp';
        const isPizz = track.type === 'pizzicato';
        const dur = Math.max(isPizz ? 0.18 : 0.28, stepDuration * (isHarp ? 4.0 : 2.1));
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = 'triangle';
        over.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        over.frequency.setValueAtTime(freq * 2, time);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.24, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(clampHz(freq * 5.2, 1200, 5800), time);
        lp.frequency.exponentialRampToValueAtTime(clampHz(freq * 1.8, 520, 2000), time + dur * 0.8);
        const stopAt = applyClickFreeAD(env.gain, 0.78, time, 0.004, dur);
        osc.connect(lp);
        over.connect(og);
        og.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        over.start(time);
        osc.stop(stopAt);
        over.stop(stopAt);
        break;
      }

      case 'elecGuitar':
      case 'sitar':
      case 'banjo': {
        const isSitar = track.type === 'sitar';
        const isBanjo = track.type === 'banjo';
        const dur = Math.max(0.24, stepDuration * (isBanjo ? 1.6 : 2.8));
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        osc.type = 'sawtooth';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(isSitar ? freq * 0.94 : freq, time);
        if (isSitar) osc.frequency.exponentialRampToValueAtTime(freq, time + 0.06);
        over.frequency.setValueAtTime(freq * (isSitar ? 1.5 : 1.498), time);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.26, time);
        bp.type = isBanjo || isSitar ? 'bandpass' : 'lowpass';
        bp.frequency.setValueAtTime(clampHz(freq * 3.0, 900, 4200), time);
        bp.Q.setValueAtTime(isSitar ? 2.4 : 1.4, time);
        const stopAt = applyClickFreeAD(env.gain, 0.62, time, 0.005, dur);
        osc.connect(bp);
        over.connect(og);
        og.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        over.start(time);
        osc.stop(stopAt);
        over.stop(stopAt);
        break;
      }

      case 'marimba':
      case 'kalimba':
      case 'steelDrum':
      case 'vibraphone':
      case 'xylophone': {
        const isVibe = track.type === 'vibraphone';
        const isXylo = track.type === 'xylophone';
        const dur = Math.max(isVibe ? 0.68 : isXylo ? 0.18 : 0.28, stepDuration * (isVibe ? 4.8 : 2.0));
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const og = ctx.createGain();
        const env = ctx.createGain();
        osc.type = 'sine';
        over.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        over.frequency.setValueAtTime(clampHz(freq * (isXylo ? 3 : 4), 240, 12000), time);
        og.gain.setValueAtTime(0.22, time);
        const stopOver = applyClickFreeAD(og.gain, 0.22, time, 0.002, 0.045);
        const stopAt = applyClickFreeAD(env.gain, 0.82, time, 0.003, dur);
        osc.connect(env);
        over.connect(og);
        og.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        over.start(time);
        osc.stop(stopAt);
        over.stop(stopOver);
        break;
      }

      case 'lead':
      case 'bell':
      case 'supersaw':
      case 'voxChop': {
        const isLead = track.type === 'lead';
        const isSupersaw = track.type === 'supersaw';
        const isVox = track.type === 'voxChop';
        const dur = Math.max(isVox ? 0.24 : 0.36, stepDuration * (isSupersaw ? 4.2 : 2.4));
        const detunes = isSupersaw ? [-18, -8, 0, 8, 18] : [-7, 7];
        const filter = ctx.createBiquadFilter();
        filter.type = isVox ? 'bandpass' : 'lowpass';
        filter.frequency.setValueAtTime(isVox ? 1200 : 4200, time);
        if (isVox) filter.frequency.exponentialRampToValueAtTime(2100, time + dur * 0.6);
        filter.Q.setValueAtTime(isVox ? 3.2 : 1.1, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, isSupersaw ? 0.24 : 0.44, time, 0.012, dur, 0.45);
        filter.connect(env);
        env.connect(voiceOut);
        detunes.forEach((d) => {
          const osc = ctx.createOscillator();
          osc.type = isLead || isSupersaw || isVox ? 'sawtooth' : 'sine';
          osc.frequency.setValueAtTime(freq, time);
          osc.detune.setValueAtTime(d, time);
          osc.connect(filter);
          osc.start(time);
          osc.stop(stopAt);
        });
        break;
      }

      case 'brassHit':
      case 'trumpet':
      case 'trombone':
      case 'frenchHorn':
      case 'saxLead':
      case 'clarinet':
      case 'oboe':
      case 'harmonica': {
        const isHit = track.type === 'brassHit';
        const isSax = track.type === 'saxLead';
        const isHorn = track.type === 'frenchHorn';
        const isBone = track.type === 'trombone';
        const dur = Math.max(0.36, stepDuration * (isHorn ? 4.0 : 2.8));
        const ratios = isHit ? [1, 1.5, 2] : [1];
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isHorn ? 1450 : isBone ? 1550 : 3200, time);
        lp.frequency.exponentialRampToValueAtTime(isHorn ? 720 : 1150, time + dur);
        lp.Q.setValueAtTime(1.4, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, isHit ? 0.36 : 0.62, time, isHorn ? 0.065 : 0.03, dur, 0.52);
        lp.connect(env);
        env.connect(voiceOut);
        ratios.forEach((r, i) => {
          const osc = ctx.createOscillator();
          osc.type = track.type === 'clarinet' ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(freq * r, time);
          osc.detune.setValueAtTime((i - 1) * 8, time);
          if (isSax) {
            const vib = ctx.createOscillator();
            const vg = ctx.createGain();
            vib.type = 'sine';
            vib.frequency.setValueAtTime(5.1, time);
            vg.gain.setValueAtTime(0.001, time);
            vg.gain.linearRampToValueAtTime(freq * 0.011, time + 0.14);
            vib.connect(vg);
            vg.connect(osc.frequency);
            vib.start(time);
            vib.stop(stopAt);
          }
          osc.connect(lp);
          osc.start(time);
          osc.stop(stopAt);
        });
        break;
      }

      case 'vinylCrackle': {
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz(3200 * pitchRatio, 900, 10500), time);
        bp.Q.setValueAtTime(0.9, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, 0.16, time, 0.015, 0.65);
        noise.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        noise.start(time);
        noise.stop(stopAt);
        break;
      }

      case 'subDrop': {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(clampHz(118 * pitchRatio, 55, 480), time);
        osc.frequency.exponentialRampToValueAtTime(clampHz(34 * pitchRatio, 26, 140), time + 1.05);
        const stopAt = applyClickFreeAD(env.gain, 0.92, time, 0.006, 1.12);
        osc.connect(env);
        env.connect(voiceOut);
        osc.start(time);
        osc.stop(stopAt);
        break;
      }

      case 'airSweep':
      case 'fx': {
        const isFx = track.type === 'fx';
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(clampHz((isFx ? 480 : 650) * pitchRatio, 200, 2800), time);
        bp.frequency.exponentialRampToValueAtTime(clampHz((isFx ? 5200 : 7600) * pitchRatio, 1600, 13800), time + (isFx ? 0.45 : 0.72));
        bp.Q.setValueAtTime(2.4, time);
        const env = ctx.createGain();
        const stopAt = applyClickFreeAD(env.gain, 0.44, time, isFx ? 0.28 : 0.55, isFx ? 0.5 : 0.78);
        noise.connect(bp);
        bp.connect(env);
        env.connect(voiceOut);
        noise.start(time);
        noise.stop(stopAt);
        break;
      }

      case 'customBeat': {
        const cfg = track.customSynth || DEFAULT_CUSTOM_SYNTH;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        const dur = Math.max(0.1, Math.min(1.1, cfg.decay || 0.32));
        const punchRatio = 1 + Math.max(0, Math.min(2.5, (cfg.punch || 0) * 2.4));
        osc1.type = cfg.waveform || 'triangle';
        osc2.type = cfg.waveform === 'sine' ? 'triangle' : cfg.waveform || 'triangle';
        osc1.frequency.setValueAtTime(freq * punchRatio, time);
        osc1.frequency.exponentialRampToValueAtTime(Math.max(28, freq), time + 0.052);
        osc2.frequency.setValueAtTime(freq * punchRatio, time);
        osc2.frequency.exponentialRampToValueAtTime(Math.max(28, freq), time + 0.052);
        osc2.detune.setValueAtTime(cfg.detune ?? 8, time);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(clampHz(freq * 6, 950, 7200), time);
        lp.frequency.exponentialRampToValueAtTime(clampHz(freq * 2.4, 420, 3200), time + dur * 0.85);
        const stopAt = applyClickFreeAD(env.gain, 0.74, time, 0.004, dur);
        osc1.connect(lp);
        osc2.connect(lp);
        lp.connect(env);
        env.connect(voiceOut);
        osc1.start(time);
        osc2.start(time);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        break;
      }
    }
  }

  triggerStepWithSubdivisions(
    track: Track,
    stepObj: StepCell,
    time: number,
    stepDuration: number,
    overrideGraph?: MasterGraphNodes,
    ignoreChance = false
  ) {
    if (!stepObj.active || track.clipKind === 'auto') return;
    if (!ignoreChance && typeof stepObj.chance === 'number' && stepObj.chance < 1) {
      if (Math.random() > Math.max(0, Math.min(1, stepObj.chance))) return;
    }

    const rawDiv = Math.round(stepObj.subdivide ?? 1);
    const subCount = Math.max(1, Math.min(4, Number.isFinite(rawDiv) ? rawDiv : 1));
    if (subCount === 1) {
      this.triggerStep(track, stepObj, time, stepDuration, overrideGraph);
      return;
    }

    const subDur = stepDuration / subCount;
    const baseVel = Math.max(0.15, Math.min(1, stepObj.vel ?? 0.85));
    for (let i = 0; i < subCount; i++) {
      // Natural rising roll articulation so 2/3/4 split hits groove instead of sounding robotic
      const rollFactor = subCount === 2 ? (i === 0 ? 1.0 : 0.82) : 0.72 + 0.28 * (i / (subCount - 1));
      this.triggerStep(
        track,
        {
          ...stepObj,
          vel: Math.max(0.15, Math.min(1, baseVel * rollFactor)),
        },
        time + i * subDur,
        subDur,
        overrideGraph
      );
    }
  }

  async renderWavBlob(
    tracks: Track[],
    bpm: number,
    swing: number,
    stepCount: 16 | 32,
    master: MasterParams
  ): Promise<Blob> {
    const stepSec = getStepDurationSec(bpm);
    const tailSec = 1.6;
    const duration = stepCount * stepSec + tailSec;
    const sampleRate = 44100;

    const offlineCtx = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
    const offlineGraph = this.buildMasterGraph(offlineCtx, master, bpm, false);
    const anySolo = tracks.some((t) => t.solo);

    for (let s = 0; s < stepCount; s++) {
      const t = s * stepSec + getStepSwingOffsetSec(s, bpm, swing);
      tracks.forEach((trk) => {
        if (trk.clipKind === 'auto') return;
        const audible = anySolo ? trk.solo : !trk.muted;
        if (!audible) return;
        const st = trk.steps[s];
        if (st && st.active) {
          this.triggerStepWithSubdivisions(trk, st, t, stepSec, offlineGraph, true);
        }
      });
    }

    const renderedBuffer = await offlineCtx.startRendering();
    return this.audioBufferToWavBlob(renderedBuffer);
  }

  private audioBufferToWavBlob(buffer: AudioBuffer): Blob {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const bitDepth = 16;
    const numSamples = buffer.length;
    const blockAlign = numChannels * (bitDepth / 8);
    const byteRate = sampleRate * blockAlign;
    const dataSize = numSamples * blockAlign;

    const arrayBuffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(arrayBuffer);

    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const left = buffer.getChannelData(0);
    const right = numChannels > 1 ? buffer.getChannelData(1) : left;
    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const l = Math.max(-1, Math.min(1, left[i]));
      const r = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 4;
    }

    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }
}

function isSplashDur(type: TrackType): boolean {
  return type === 'splashCymbal';
}

export const audioEngine = new BeatAudioEngine();
