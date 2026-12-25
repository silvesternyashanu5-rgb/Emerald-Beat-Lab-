/**
 * Studio-grade Web Audio DSP helpers:
 * - Zero-click envelope shaping (smooth micro-fades on attack & release)
 * - Clean normalized tanh analog saturation (zero low-level fuzz/buzz)
 * - Damped studio room reverb impulse & TR-808 metallic cymbal buffer
 * - Smooth bass/808 sub harmonics that translate on both subwoofers & phone speakers
 */

export function buildAnalogSaturationCurve(amount = 0): Float32Array<ArrayBuffer> {
  const nSamples = 2048;
  const buffer = new ArrayBuffer(nSamples * 4);
  const curve = new Float32Array(buffer);
  const amt = Math.max(0, Math.min(1, amount));

  if (amt <= 0.01) {
    for (let i = 0; i < nSamples; i++) {
      curve[i] = (i * 2) / (nSamples - 1) - 1;
    }
    return curve;
  }

  // Normalized tanh soft-clipping:
  // Linear near 0 (clean quiet tails, zero fuzz), gently rounds peaks cleanly.
  const drive = 1 + amt * 2.2;
  const norm = Math.tanh(drive);
  for (let i = 0; i < nSamples; i++) {
    const x = (i * 2) / (nSamples - 1) - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  return curve;
}

export function buildBassWarmthCurve(driveAmount = 0.45): Float32Array<ArrayBuffer> {
  const nSamples = 2048;
  const buffer = new ArrayBuffer(nSamples * 4);
  const curve = new Float32Array(buffer);
  const drive = 1.15 + Math.max(0, Math.min(1, driveAmount)) * 2.35;
  const norm = Math.tanh(drive);
  for (let i = 0; i < nSamples; i++) {
    const x = (i * 2) / (nSamples - 1) - 1;
    // Gentle asymmetric 2nd-harmonic warmth so 808s/subs translate clearly without fuzz
    const biased = x + 0.05 * x * x;
    curve[i] = Math.max(-1, Math.min(1, Math.tanh(biased * drive) / norm));
  }
  return curve;
}

export function buildNoiseBuffer(ctx: BaseAudioContext, durationSec = 2.0): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    // Slight pink-tilted white noise for smoother studio percussion & breath transients
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (white * 0.55 + (b0 + b1 + b2) * 0.65)));
    }
  }
  return buffer;
}

export function buildMetallicBuffer(ctx: BaseAudioContext, durationSec = 1.4): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);
  // Classic TR-808 inharmonic metallic ratios for crisp, real hi-hats & cymbals
  const ratios = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const chDetune = ch === 0 ? 1.0 : 1.007;
    let hpPrev = 0;
    let prevIn = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      let metal = 0;
      for (let r = 0; r < ratios.length; r++) {
        const phase = 2 * Math.PI * ratios[r] * chDetune * t;
        metal += Math.sin(phase) >= 0 ? 1 : -1;
      }
      metal /= ratios.length;
      const air = Math.random() * 2 - 1;
      const mixed = metal * 0.48 + air * 0.52;
      // 1-pole gentle high-pass inside buffer so cymbals never have low-mid mud
      const hp = 0.88 * (hpPrev + mixed - prevIn);
      hpPrev = hp;
      prevIn = mixed;
      data[i] = Math.max(-1, Math.min(1, hp * 0.85));
    }
  }
  return buffer;
}

export function buildStudioImpulseResponse(
  ctx: BaseAudioContext,
  duration = 1.65,
  decay = 2.8
): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, len, rate);
  const preDelaySamples = Math.floor(rate * 0.012);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lpState = 0;
    for (let i = 0; i < len; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const normIdx = (i - preDelaySamples) / Math.max(1, len - preDelaySamples);
      // Smooth 4ms room bloom onset + natural exponential tail
      const attackEnv = Math.min(1, (i - preDelaySamples) / (rate * 0.008));
      const decayEnv = Math.pow(1 - normIdx, decay);
      const white = Math.random() * 2 - 1;
      // Progressive high-frequency air damping over reverb tail (warm hall, zero hiss)
      const dampCoeff = 0.35 + 0.52 * normIdx;
      lpState = lpState * dampCoeff + white * (1 - dampCoeff);
      data[i] = lpState * attackEnv * decayEnv * 0.72;
    }
  }
  return impulse;
}

export function clampHz(hz: number, min = 24, max = 16000): number {
  if (!Number.isFinite(hz)) return min;
  return Math.max(min, Math.min(max, hz));
}

/**
 * Guarantees a click-free exponential + zero-crossing fade-out envelope.
 * Never starts instantaneously from 0 -> peak, and always ramps cleanly to 0 before osc.stop().
 */
export function applyClickFreeAD(
  gainParam: AudioParam,
  peak: number,
  startTime: number,
  attackSec: number,
  decaySec: number,
  sustainRatio = 0
): number {
  const safePeak = Math.max(0.001, peak);
  const atk = Math.max(0.002, attackSec);
  const dur = Math.max(0.03, decaySec);
  const stopTail = 0.016;

  gainParam.cancelScheduledValues(startTime);
  gainParam.setValueAtTime(0.0001, startTime);
  gainParam.linearRampToValueAtTime(safePeak, startTime + atk);

  if (sustainRatio > 0.02 && dur > atk + 0.06) {
    const holdLevel = Math.max(0.0005, safePeak * sustainRatio);
    gainParam.linearRampToValueAtTime(holdLevel, startTime + dur * 0.68);
  }
  gainParam.exponentialRampToValueAtTime(0.0003, startTime + dur);
  gainParam.linearRampToValueAtTime(0, startTime + dur + stopTail);
  return startTime + dur + stopTail + 0.012;
}
