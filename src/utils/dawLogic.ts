import {
  BeatProject,
  CustomSynthSettings,
  MasterParams,
  ScaleType,
  StepCell,
  Track,
  TrackCategory,
  TrackType,
} from '../types/daw';

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const SCALES: Record<ScaleType, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export interface PianoNoteInfo {
  midi: number;
  label: string;
  noteIndex: number;
  isBlack: boolean;
}

export const PIANO_NOTES: PianoNoteInfo[] = Array.from({ length: 49 }, (_, i) => {
  const midi = 84 - i; // C6 down to C2 so drums, subs, bass, and leads all stay visible
  const name = NOTE_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return {
    midi,
    label: `${name}${octave}`,
    noteIndex: midi % 12,
    isBlack: name.includes('#'),
  };
});

export const DRUM_KIT_LABELS: Record<number, string> = {
  36: 'Kick',
  37: 'SubKick',
  38: 'Snare',
  39: 'Clap',
  40: 'Rim',
  41: 'LoTom',
  42: 'C-Hat',
  43: 'Tom2',
  44: 'P-Hat',
  45: 'MdTom',
  46: 'O-Hat',
  47: 'HiTom',
  48: 'Crash',
  49: 'Splash',
  50: 'RideBell',
  51: 'Ride',
  52: 'China',
  53: 'Tamb',
  54: 'Cowbell',
  55: 'Shaker',
  56: 'Wood',
  57: 'Snap',
  58: 'CongaL',
  59: 'CongaH',
};

export const DEFAULT_TOTAL_BARS = 48;

export const DEFAULT_MASTER: MasterParams = {
  vol: 0.85,
  hpf: 28,
  lpf: 16500,
  delayMix: 0.22,
  reverbMix: 0.28,
  drive: 0.14,
};

export const DEFAULT_CUSTOM_SYNTH: CustomSynthSettings = {
  waveform: 'triangle',
  punch: 0.35,
  decay: 0.32,
  detune: 8,
};

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 122;
  return Math.max(55, Math.min(200, Math.round(bpm)));
}

export function clampSwing(swing: number): number {
  if (!Number.isFinite(swing)) return 0;
  return Math.max(0, Math.min(65, Math.round(swing)));
}

export function midiToFreq(midi: number, semitoneOffset = 0): number {
  return 440 * Math.pow(2, (midi + semitoneOffset - 69) / 12);
}

export function formatMidiNote(midi: number): string {
  const clamped = Math.max(0, Math.min(127, Math.round(midi)));
  const name = NOTE_NAMES[clamped % 12];
  const octave = Math.floor(clamped / 12) - 1;
  return `${name}${octave}`;
}

export function isNoteInScale(noteIndex: number, scaleRoot: number, scaleType: ScaleType): boolean {
  if (scaleType === 'chromatic') return true;
  const intervals = SCALES[scaleType] || SCALES.minor;
  const rel = ((noteIndex - scaleRoot) % 12 + 12) % 12;
  return intervals.includes(rel);
}

export function getStepDurationSec(bpm: number): number {
  return 60 / clampBpm(bpm) / 4;
}

export function getStepSwingOffsetSec(stepIndex: number, bpm: number, swingPct: number): number {
  if (stepIndex % 2 === 0) return 0;
  const stepDur = getStepDurationSec(bpm);
  return (clampSwing(swingPct) / 100) * stepDur * 0.45;
}

export function makeEmptySteps(len = 32, defaultNote = 60): StepCell[] {
  return Array.from({ length: len }, () => ({
    active: false,
    vel: 0.85,
    note: defaultNote,
  }));
}

export interface TrackDefaults {
  name: string;
  category: TrackCategory;
  clipKind: 'drum' | 'midi' | 'audio' | 'auto';
  vol: number;
  pan: number;
  pitch: number;
  cutoff: number;
  q: number;
  drive: number;
  send: number;
  defaultNote: number;
  color: string;
  clipBg: string;
  clipBorder: string;
  clipText: string;
  clipLabel: string;
}

export const TRACK_DEFAULTS: Record<TrackType, TrackDefaults> = {
  kick808: {
    name: '808 Kick & Perc',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.94,
    pan: 0,
    pitch: 0,
    cutoff: 5200,
    q: 1.1,
    drive: 0.28,
    send: 0.05,
    defaultNote: 48,
    color: '#00C853',
    clipBg: '#00E676',
    clipBorder: '#00B248',
    clipText: '#052E16',
    clipLabel: '808 Kick & Perc',
  },
  kick: {
    name: 'Punchy Kick',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.92,
    pan: 0,
    pitch: 0,
    cutoff: 4800,
    q: 1.0,
    drive: 0.24,
    send: 0.04,
    defaultNote: 60,
    color: '#10B981',
    clipBg: '#34D399',
    clipBorder: '#059669',
    clipText: '#052E16',
    clipLabel: 'Punchy Kick',
  },
  subKick: {
    name: 'Deep Sub Kick',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.94,
    pan: 0,
    pitch: 0,
    cutoff: 2200,
    q: 1.1,
    drive: 0.2,
    send: 0.04,
    defaultNote: 45,
    color: '#047857',
    clipBg: '#34D399',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Sub Kick',
  },
  drillKick: {
    name: 'UK Drill Kick',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.94,
    pan: 0,
    pitch: 0,
    cutoff: 5600,
    q: 1.3,
    drive: 0.36,
    send: 0.06,
    defaultNote: 48,
    color: '#15803D',
    clipBg: '#4ADE80',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Drill Kick',
  },
  acousticKick: {
    name: 'Acoustic Rock Kick',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.9,
    pan: 0,
    pitch: 0,
    cutoff: 4200,
    q: 1.0,
    drive: 0.16,
    send: 0.1,
    defaultNote: 52,
    color: '#16A34A',
    clipBg: '#86EFAC',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Acoustic Kick',
  },
  snare: {
    name: 'Trap Snare',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.84,
    pan: 0.03,
    pitch: 0,
    cutoff: 7800,
    q: 1.1,
    drive: 0.18,
    send: 0.22,
    defaultNote: 60,
    color: '#059669',
    clipBg: '#6EE7B7',
    clipBorder: '#10B981',
    clipText: '#064E3B',
    clipLabel: 'Trap Snare',
  },
  acousticSnare: {
    name: 'Acoustic Snare',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.82,
    pan: 0.02,
    pitch: 0,
    cutoff: 6800,
    q: 1.0,
    drive: 0.14,
    send: 0.26,
    defaultNote: 58,
    color: '#0D9488',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Live Snare',
  },
  clap: {
    name: 'Crisp Clap',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.82,
    pan: -0.05,
    pitch: 0,
    cutoff: 8200,
    q: 1.2,
    drive: 0.15,
    send: 0.28,
    defaultNote: 60,
    color: '#22C55E',
    clipBg: '#86EFAC',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Crisp Clap',
  },
  snap: {
    name: 'Finger Snap',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.72,
    pan: -0.08,
    pitch: 0,
    cutoff: 9200,
    q: 1.6,
    drive: 0.08,
    send: 0.3,
    defaultNote: 72,
    color: '#34D399',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'Finger Snap',
  },
  rimshot: {
    name: 'Crisp Rimshot',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.78,
    pan: 0.1,
    pitch: 0,
    cutoff: 6400,
    q: 1.7,
    drive: 0.16,
    send: 0.2,
    defaultNote: 68,
    color: '#65A30D',
    clipBg: '#D9F99D',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Rimshot',
  },
  chat: {
    name: 'Closed Hi-Hat',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.58,
    pan: -0.18,
    pitch: 0,
    cutoff: 12000,
    q: 1.4,
    drive: 0.08,
    send: 0.14,
    defaultNote: 60,
    color: '#34D399',
    clipBg: '#A7F3D0',
    clipBorder: '#34D399',
    clipText: '#064E3B',
    clipLabel: 'Closed Hats',
  },
  ohat: {
    name: 'Open Hi-Hat',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.52,
    pan: 0.22,
    pitch: 0,
    cutoff: 9800,
    q: 1.3,
    drive: 0.1,
    send: 0.30,
    defaultNote: 60,
    color: '#14B8A6',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#134E4A',
    clipLabel: 'Open Hat',
  },
  crash: {
    name: 'Crash Cymbal',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.48,
    pan: 0.24,
    pitch: 0,
    cutoff: 11200,
    q: 1.0,
    drive: 0.08,
    send: 0.42,
    defaultNote: 60,
    color: '#06B6D4',
    clipBg: '#A5F3FC',
    clipBorder: '#0891B2',
    clipText: '#083344',
    clipLabel: 'Crash Cymbal',
  },
  ride: {
    name: 'Ride Cymbal',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.5,
    pan: 0.2,
    pitch: 0,
    cutoff: 10800,
    q: 1.4,
    drive: 0.06,
    send: 0.28,
    defaultNote: 72,
    color: '#0891B2',
    clipBg: '#CFFAFE',
    clipBorder: '#0E7490',
    clipText: '#164E63',
    clipLabel: 'Ride Bell',
  },
  perc: {
    name: 'Rim / Bounce Perc',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.62,
    pan: -0.24,
    pitch: 2,
    cutoff: 6600,
    q: 1.9,
    drive: 0.14,
    send: 0.22,
    defaultNote: 67,
    color: '#84CC16',
    clipBg: '#BEF264',
    clipBorder: '#65A30D',
    clipText: '#1A2E05',
    clipLabel: 'Bounce Perc',
  },
  tom808: {
    name: 'Afro Log / 808 Tom',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.88,
    pan: 0.05,
    pitch: 0,
    cutoff: 3200,
    q: 1.6,
    drive: 0.26,
    send: 0.14,
    defaultNote: 50,
    color: '#059669',
    clipBg: '#6EE7B7',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Log Drum / 808 Tom',
  },
  cowbell: {
    name: '808 Cowbell',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.68,
    pan: 0.14,
    pitch: 0,
    cutoff: 7200,
    q: 2.2,
    drive: 0.22,
    send: 0.24,
    defaultNote: 69,
    color: '#10B981',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: '808 Cowbell',
  },
  shaker: {
    name: 'Crisp Shaker',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.56,
    pan: -0.22,
    pitch: 0,
    cutoff: 11500,
    q: 1.2,
    drive: 0.06,
    send: 0.16,
    defaultNote: 60,
    color: '#2DD4BF',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#134E4A',
    clipLabel: 'Shaker Groove',
  },
  conga: {
    name: 'Latin Conga',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.78,
    pan: -0.2,
    pitch: 0,
    cutoff: 4200,
    q: 1.5,
    drive: 0.12,
    send: 0.22,
    defaultNote: 55,
    color: '#16A34A',
    clipBg: '#BBF7D0',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Latin Conga',
  },
  bongo: {
    name: 'Crisp Bongo',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.74,
    pan: 0.18,
    pitch: 0,
    cutoff: 5200,
    q: 1.6,
    drive: 0.1,
    send: 0.2,
    defaultNote: 64,
    color: '#84CC16',
    clipBg: '#ECFCCB',
    clipBorder: '#65A30D',
    clipText: '#1A2E05',
    clipLabel: 'Crisp Bongo',
  },
  tambourine: {
    name: 'Bright Tambourine',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.54,
    pan: 0.26,
    pitch: 0,
    cutoff: 12200,
    q: 1.3,
    drive: 0.08,
    send: 0.24,
    defaultNote: 72,
    color: '#10B981',
    clipBg: '#D1FAE5',
    clipBorder: '#10B981',
    clipText: '#064E3B',
    clipLabel: 'Tambourine',
  },
  woodblock: {
    name: 'Studio Woodblock',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.68,
    pan: -0.14,
    pitch: 0,
    cutoff: 5800,
    q: 2.2,
    drive: 0.1,
    send: 0.2,
    defaultNote: 76,
    color: '#4D7C0F',
    clipBg: '#D9F99D',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Woodblock',
  },
  trianglePerc: {
    name: 'Sparkle Triangle',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.44,
    pan: 0.28,
    pitch: 0,
    cutoff: 14000,
    q: 2.4,
    drive: 0.04,
    send: 0.36,
    defaultNote: 84,
    color: '#14B8A6',
    clipBg: '#CCFBF1',
    clipBorder: '#0D9488',
    clipText: '#115E59',
    clipLabel: 'Triangle',
  },
  guiro: {
    name: 'Afro / Latin Guiro',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.56,
    pan: -0.25,
    pitch: 0,
    cutoff: 7600,
    q: 1.8,
    drive: 0.12,
    send: 0.18,
    defaultNote: 64,
    color: '#059669',
    clipBg: '#A7F3D0',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Guiro Scrape',
  },
  sub808: {
    name: 'Sub Bounce 808',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.90,
    pan: 0,
    pitch: -12,
    cutoff: 980,
    q: 1.4,
    drive: 0.36,
    send: 0.05,
    defaultNote: 57,
    color: '#00C853',
    clipBg: '#4ADE80',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Sub 808',
  },
  pickedBass: {
    name: 'Picked Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.84,
    pan: -0.05,
    pitch: -12,
    cutoff: 2700,
    q: 1.5,
    drive: 0.22,
    send: 0.12,
    defaultNote: 57,
    color: '#65A30D',
    clipBg: '#A3E635',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Picked Bass',
  },
  reeseBass: {
    name: 'Dark Reese Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.82,
    pan: 0,
    pitch: -12,
    cutoff: 1550,
    q: 1.8,
    drive: 0.34,
    send: 0.16,
    defaultNote: 55,
    color: '#15803D',
    clipBg: '#86EFAC',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Reese Bass',
  },
  glide808: {
    name: 'Sliding Drill 808',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.92,
    pan: 0,
    pitch: -12,
    cutoff: 1150,
    q: 1.5,
    drive: 0.42,
    send: 0.06,
    defaultNote: 57,
    color: '#00B248',
    clipBg: '#4ADE80',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Glide 808',
  },
  acidBass: {
    name: 'Acid 303 Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.78,
    pan: 0,
    pitch: -12,
    cutoff: 2200,
    q: 4.5,
    drive: 0.38,
    send: 0.18,
    defaultNote: 57,
    color: '#65A30D',
    clipBg: '#BEF264',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Acid 303',
  },
  synthBass: {
    name: 'Punchy Synth Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.82,
    pan: 0,
    pitch: -12,
    cutoff: 2400,
    q: 1.6,
    drive: 0.2,
    send: 0.1,
    defaultNote: 57,
    color: '#0D9488',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Synth Bass',
  },
  slapBass: {
    name: 'Funk Slap Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.84,
    pan: -0.04,
    pitch: -12,
    cutoff: 4200,
    q: 1.8,
    drive: 0.18,
    send: 0.12,
    defaultNote: 57,
    color: '#16A34A',
    clipBg: '#86EFAC',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Slap Bass',
  },
  uprightBass: {
    name: 'Warm Upright Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.84,
    pan: -0.06,
    pitch: -12,
    cutoff: 1650,
    q: 1.2,
    drive: 0.08,
    send: 0.18,
    defaultNote: 57,
    color: '#047857',
    clipBg: '#6EE7B7',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Upright Bass',
  },
  fmBass: {
    name: 'UK Garage FM Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.84,
    pan: 0,
    pitch: -12,
    cutoff: 2600,
    q: 1.7,
    drive: 0.24,
    send: 0.1,
    defaultNote: 57,
    color: '#059669',
    clipBg: '#34D399',
    clipBorder: '#059669',
    clipText: '#022C22',
    clipLabel: 'FM Donk Bass',
  },
  wobbleBass: {
    name: 'Dubstep Wobble Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.84,
    pan: 0,
    pitch: -12,
    cutoff: 1850,
    q: 3.2,
    drive: 0.44,
    send: 0.14,
    defaultNote: 52,
    color: '#0F766E',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Wobble Bass',
  },
  flute: {
    name: 'Flute Diminuendo',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: 0.08,
    pitch: 0,
    cutoff: 4600,
    q: 1.4,
    drive: 0.08,
    send: 0.42,
    defaultNote: 76,
    color: '#10B981',
    clipBg: '#5EEAD4',
    clipBorder: '#0D9488',
    clipText: '#042F2E',
    clipLabel: 'Flute Diminuendo',
  },
  strings: {
    name: 'Lush Strings (Audio)',
    category: 'Melody & Audio',
    clipKind: 'audio',
    vol: 0.70,
    pan: 0.12,
    pitch: 0,
    cutoff: 4000,
    q: 1.1,
    drive: 0.10,
    send: 0.46,
    defaultNote: 60,
    color: '#06B6D4',
    clipBg: '#99F6E4',
    clipBorder: '#14B8A6',
    clipText: '#042F2E',
    clipLabel: 'Strings_Hook_Loop.wav',
  },
  lead: {
    name: 'Melody Lead',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.08,
    pitch: 0,
    cutoff: 5800,
    q: 1.6,
    drive: 0.14,
    send: 0.36,
    defaultNote: 72,
    color: '#00B248',
    clipBg: '#34D399',
    clipBorder: '#059669',
    clipText: '#052E16',
    clipLabel: 'Melody Lead',
  },
  bell: {
    name: 'Dream Bell',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: -0.06,
    pitch: 0,
    cutoff: 6200,
    q: 1.7,
    drive: 0.12,
    send: 0.38,
    defaultNote: 74,
    color: '#22C55E',
    clipBg: '#86EFAC',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Dream Bell',
  },
  pad: {
    name: 'Floating Pad',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.58,
    pan: 0.1,
    pitch: 0,
    cutoff: 2400,
    q: 1.2,
    drive: 0.18,
    send: 0.45,
    defaultNote: 60,
    color: '#10B981',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'Floating Pad',
  },
  fx: {
    name: 'FX Riser / Impact',
    category: 'Melody & Audio',
    clipKind: 'audio',
    vol: 0.52,
    pan: 0,
    pitch: 0,
    cutoff: 6800,
    q: 2.0,
    drive: 0.18,
    send: 0.54,
    defaultNote: 64,
    color: '#0D9488',
    clipBg: '#CCFBF1',
    clipBorder: '#0D9488',
    clipText: '#134E4A',
    clipLabel: 'FX_Riser_Hit.wav',
  },
  epiano: {
    name: 'Warm E-Piano',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: 0.04,
    pitch: 0,
    cutoff: 4400,
    q: 1.2,
    drive: 0.08,
    send: 0.36,
    defaultNote: 69,
    color: '#10B981',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'Warm E-Piano',
  },
  pluckSynth: {
    name: 'Afro / Dance Pluck',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.1,
    pitch: 0,
    cutoff: 6400,
    q: 1.8,
    drive: 0.14,
    send: 0.32,
    defaultNote: 72,
    color: '#00C853',
    clipBg: '#6EE7B7',
    clipBorder: '#059669',
    clipText: '#022C22',
    clipLabel: 'Afro Pluck',
  },
  brassHit: {
    name: 'Trap Brass Stab',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.72,
    pan: 0,
    pitch: 0,
    cutoff: 3600,
    q: 1.5,
    drive: 0.24,
    send: 0.38,
    defaultNote: 57,
    color: '#16A34A',
    clipBg: '#BBF7D0',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Brass Stab',
  },
  grandPiano: {
    name: 'Grand Piano',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.03,
    pitch: 0,
    cutoff: 6200,
    q: 1.1,
    drive: 0.06,
    send: 0.34,
    defaultNote: 69,
    color: '#059669',
    clipBg: '#D1FAE5',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'Grand Piano',
  },
  guitarPluck: {
    name: 'Nylon Acoustic Guitar',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.1,
    pitch: 0,
    cutoff: 4800,
    q: 1.3,
    drive: 0.08,
    send: 0.32,
    defaultNote: 69,
    color: '#65A30D',
    clipBg: '#ECFCCB',
    clipBorder: '#65A30D',
    clipText: '#1A2E05',
    clipLabel: 'Nylon Guitar',
  },
  elecGuitar: {
    name: 'Crunch Electric Guitar',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.72,
    pan: 0.14,
    pitch: 0,
    cutoff: 3800,
    q: 1.6,
    drive: 0.46,
    send: 0.26,
    defaultNote: 57,
    color: '#15803D',
    clipBg: '#BBF7D0',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Electric Guitar',
  },
  marimba: {
    name: 'Tropical Marimba',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: -0.12,
    pitch: 0,
    cutoff: 5200,
    q: 1.3,
    drive: 0.06,
    send: 0.28,
    defaultNote: 72,
    color: '#00C853',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'Marimba',
  },
  kalimba: {
    name: 'Afro Kalimba',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: 0.12,
    pitch: 0,
    cutoff: 6800,
    q: 1.5,
    drive: 0.04,
    send: 0.38,
    defaultNote: 76,
    color: '#22C55E',
    clipBg: '#DCFCE7',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Afro Kalimba',
  },
  organ: {
    name: 'Soul / Gospel Organ',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.72,
    pan: -0.05,
    pitch: 0,
    cutoff: 4400,
    q: 1.2,
    drive: 0.18,
    send: 0.34,
    defaultNote: 64,
    color: '#0D9488',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#134E4A',
    clipLabel: 'Soul Organ',
  },
  saxLead: {
    name: 'Smooth Sax Lead',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.74,
    pan: 0.08,
    pitch: 0,
    cutoff: 3200,
    q: 1.8,
    drive: 0.16,
    send: 0.4,
    defaultNote: 72,
    color: '#047857',
    clipBg: '#6EE7B7',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Smooth Sax',
  },
  choirPad: {
    name: 'Ethereal Choir Pad',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.64,
    pan: 0,
    pitch: 0,
    cutoff: 2800,
    q: 1.5,
    drive: 0.08,
    send: 0.52,
    defaultNote: 60,
    color: '#0891B2',
    clipBg: '#CFFAFE',
    clipBorder: '#0891B2',
    clipText: '#083344',
    clipLabel: 'Choir Pad',
  },
  harp: {
    name: 'Crystal Harp',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.74,
    pan: -0.14,
    pitch: 0,
    cutoff: 7600,
    q: 1.4,
    drive: 0.04,
    send: 0.46,
    defaultNote: 76,
    color: '#14B8A6',
    clipBg: '#CCFBF1',
    clipBorder: '#14B8A6',
    clipText: '#115E59',
    clipLabel: 'Crystal Harp',
  },
  supersaw: {
    name: 'Festival Supersaw',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.68,
    pan: 0,
    pitch: 0,
    cutoff: 7800,
    q: 1.3,
    drive: 0.22,
    send: 0.42,
    defaultNote: 60,
    color: '#00E676',
    clipBg: '#BBF7D0',
    clipBorder: '#00B248',
    clipText: '#052E16',
    clipLabel: 'Supersaw Stack',
  },
  voxChop: {
    name: 'Vocal Chop Synth',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.74,
    pan: 0.1,
    pitch: 0,
    cutoff: 4600,
    q: 2.2,
    drive: 0.14,
    send: 0.38,
    defaultNote: 72,
    color: '#10B981',
    clipBg: '#A7F3D0',
    clipBorder: '#10B981',
    clipText: '#064E3B',
    clipLabel: 'Vocal Chop',
  },
  vinylCrackle: {
    name: 'Vinyl Texture (Audio)',
    category: 'Melody & Audio',
    clipKind: 'audio',
    vol: 0.38,
    pan: 0,
    pitch: 0,
    cutoff: 6400,
    q: 1.1,
    drive: 0.06,
    send: 0.18,
    defaultNote: 60,
    color: '#475569',
    clipBg: '#E2E8F0',
    clipBorder: '#64748B',
    clipText: '#0F172A',
    clipLabel: 'Vinyl_Crackle.wav',
  },
  subDrop: {
    name: 'Cinematic Sub Drop',
    category: 'Melody & Audio',
    clipKind: 'audio',
    vol: 0.88,
    pan: 0,
    pitch: 0,
    cutoff: 1200,
    q: 1.2,
    drive: 0.28,
    send: 0.26,
    defaultNote: 45,
    color: '#0F766E',
    clipBg: '#99F6E4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Sub_Drop_Boom.wav',
  },
  airSweep: {
    name: 'Reverse Air Sweep',
    category: 'Melody & Audio',
    clipKind: 'audio',
    vol: 0.5,
    pan: 0,
    pitch: 0,
    cutoff: 9200,
    q: 2.1,
    drive: 0.1,
    send: 0.48,
    defaultNote: 68,
    color: '#06B6D4',
    clipBg: '#CFFAFE',
    clipBorder: '#06B6D4',
    clipText: '#083344',
    clipLabel: 'Air_Sweep_Up.wav',
  },
  customBeat: {
    name: 'Custom Beat Sound',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.84,
    pan: 0,
    pitch: 0,
    cutoff: 6200,
    q: 1.4,
    drive: 0.16,
    send: 0.22,
    defaultNote: 69,
    color: '#00B248',
    clipBg: '#00E676',
    clipBorder: '#009E40',
    clipText: '#052E16',
    clipLabel: 'Custom Beat',
  },
  // ==================== NEW DRUMS & PERCUSSION (10) ====================
  drumKit: {
    name: 'Full Drum Kit',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.92,
    pan: 0,
    pitch: 0,
    cutoff: 8800,
    q: 1.0,
    drive: 0.14,
    send: 0.16,
    defaultNote: 36,
    color: '#059669',
    clipBg: '#34D399',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Full Drum Kit',
  },
  tomHigh: {
    name: 'Acoustic High Tom',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.86,
    pan: -0.18,
    pitch: 0,
    cutoff: 5200,
    q: 1.0,
    drive: 0.1,
    send: 0.2,
    defaultNote: 55,
    color: '#10B981',
    clipBg: '#6EE7B7',
    clipBorder: '#059669',
    clipText: '#064E3B',
    clipLabel: 'High Tom',
  },
  tomMid: {
    name: 'Acoustic Mid Tom',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.88,
    pan: 0.08,
    pitch: 0,
    cutoff: 4400,
    q: 1.0,
    drive: 0.12,
    send: 0.22,
    defaultNote: 50,
    color: '#0D9488',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Mid Tom',
  },
  tomFloor: {
    name: 'Acoustic Floor Tom',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.9,
    pan: 0.22,
    pitch: 0,
    cutoff: 3200,
    q: 1.1,
    drive: 0.14,
    send: 0.24,
    defaultNote: 43,
    color: '#047857',
    clipBg: '#6EE7B7',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Floor Tom',
  },
  timpani: {
    name: 'Orchestral Timpani',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.9,
    pan: -0.1,
    pitch: 0,
    cutoff: 2400,
    q: 1.1,
    drive: 0.08,
    send: 0.42,
    defaultNote: 45,
    color: '#15803D',
    clipBg: '#86EFAC',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Timpani',
  },
  djembe: {
    name: 'African Djembe',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.88,
    pan: -0.12,
    pitch: 0,
    cutoff: 6000,
    q: 1.0,
    drive: 0.12,
    send: 0.2,
    defaultNote: 55,
    color: '#65A30D',
    clipBg: '#BEF264',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Djembe',
  },
  tabla: {
    name: 'Indian Tabla',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.84,
    pan: 0.12,
    pitch: 0,
    cutoff: 6800,
    q: 1.2,
    drive: 0.08,
    send: 0.22,
    defaultNote: 62,
    color: '#84CC16',
    clipBg: '#D9F99D',
    clipBorder: '#65A30D',
    clipText: '#1A2E05',
    clipLabel: 'Tabla',
  },
  cajon: {
    name: 'Acoustic Cajon',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.88,
    pan: 0,
    pitch: 0,
    cutoff: 5400,
    q: 1.0,
    drive: 0.12,
    send: 0.18,
    defaultNote: 48,
    color: '#16A34A',
    clipBg: '#86EFAC',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Cajon',
  },
  splashCymbal: {
    name: 'Splash Cymbal',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.72,
    pan: -0.24,
    pitch: 0,
    cutoff: 12000,
    q: 0.9,
    drive: 0.06,
    send: 0.28,
    defaultNote: 76,
    color: '#06B6D4',
    clipBg: '#A5F3FC',
    clipBorder: '#0891B2',
    clipText: '#083344',
    clipLabel: 'Splash',
  },
  chinaCymbal: {
    name: 'China Cymbal',
    category: 'Drums & 808',
    clipKind: 'drum',
    vol: 0.76,
    pan: 0.26,
    pitch: 0,
    cutoff: 10500,
    q: 1.2,
    drive: 0.22,
    send: 0.3,
    defaultNote: 72,
    color: '#0891B2',
    clipBg: '#67E8F9',
    clipBorder: '#0E7490',
    clipText: '#083344',
    clipLabel: 'China',
  },
  // ==================== NEW BASS & SUB (4) ====================
  tubaBass: {
    name: 'Brass Tuba Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.9,
    pan: 0,
    pitch: 0,
    cutoff: 1400,
    q: 1.3,
    drive: 0.14,
    send: 0.24,
    defaultNote: 45,
    color: '#0F766E',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Tuba Bass',
  },
  cleanSub: {
    name: 'Clean Sine Sub',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.94,
    pan: 0,
    pitch: 0,
    cutoff: 380,
    q: 0.8,
    drive: 0.04,
    send: 0.0,
    defaultNote: 45,
    color: '#047857',
    clipBg: '#34D399',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'Sine Sub',
  },
  fretlessBass: {
    name: 'Fretless Bass',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.86,
    pan: 0,
    pitch: 0,
    cutoff: 2200,
    q: 1.1,
    drive: 0.08,
    send: 0.14,
    defaultNote: 48,
    color: '#16A34A',
    clipBg: '#86EFAC',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Fretless Bass',
  },
  bass808Dist: {
    name: 'Distorted Rage 808',
    category: 'Bass & Sub',
    clipKind: 'midi',
    vol: 0.92,
    pan: 0,
    pitch: 0,
    cutoff: 1800,
    q: 1.6,
    drive: 0.65,
    send: 0.06,
    defaultNote: 45,
    color: '#15803D',
    clipBg: '#4ADE80',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Rage 808',
  },
  // ==================== NEW PIANOS & KEYBOARDS (7) ====================
  uprightPiano: {
    name: 'Upright Felt Piano',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.82,
    pan: -0.05,
    pitch: 0,
    cutoff: 3200,
    q: 0.9,
    drive: 0.04,
    send: 0.36,
    defaultNote: 64,
    color: '#047857',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#022C22',
    clipLabel: 'Felt Piano',
  },
  classicKeyboard: {
    name: 'Classic Keyboard',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.82,
    pan: 0,
    pitch: 0,
    cutoff: 6800,
    q: 1.0,
    drive: 0.08,
    send: 0.24,
    defaultNote: 67,
    color: '#00C853',
    clipBg: '#86EFAC',
    clipBorder: '#00B248',
    clipText: '#052E16',
    clipLabel: 'Keyboard',
  },
  clavinet: {
    name: 'Funk Clavinet',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.08,
    pitch: 0,
    cutoff: 7200,
    q: 1.5,
    drive: 0.22,
    send: 0.14,
    defaultNote: 64,
    color: '#65A30D',
    clipBg: '#D9F99D',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Clavinet',
  },
  harpsichord: {
    name: 'Vintage Harpsichord',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.08,
    pitch: 0,
    cutoff: 8800,
    q: 1.2,
    drive: 0.1,
    send: 0.28,
    defaultNote: 69,
    color: '#0D9488',
    clipBg: '#99F6E4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Harpsichord',
  },
  pipeOrgan: {
    name: 'Cathedral Pipe Organ',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: 0,
    pitch: 0,
    cutoff: 5400,
    q: 1.0,
    drive: 0.08,
    send: 0.52,
    defaultNote: 60,
    color: '#0F766E',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Pipe Organ',
  },
  celesta: {
    name: 'Sparkling Celesta',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.74,
    pan: 0.12,
    pitch: 0,
    cutoff: 10800,
    q: 0.9,
    drive: 0.0,
    send: 0.44,
    defaultNote: 76,
    color: '#14B8A6',
    clipBg: '#99F6E4',
    clipBorder: '#14B8A6',
    clipText: '#042F2E',
    clipLabel: 'Celesta',
  },
  accordion: {
    name: 'Warm Accordion',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.08,
    pitch: 0,
    cutoff: 5000,
    q: 1.3,
    drive: 0.08,
    send: 0.26,
    defaultNote: 67,
    color: '#22C55E',
    clipBg: '#BBF7D0',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Accordion',
  },
  // ==================== NEW VIOLIN & BOWED STRINGS (5) ====================
  violin: {
    name: 'Solo Violin',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: -0.1,
    pitch: 0,
    cutoff: 6400,
    q: 1.3,
    drive: 0.06,
    send: 0.4,
    defaultNote: 76,
    color: '#06B6D4',
    clipBg: '#A5F3FC',
    clipBorder: '#0891B2',
    clipText: '#083344',
    clipLabel: 'Solo Violin',
  },
  electricViolin: {
    name: 'Electric Violin',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.1,
    pitch: 0,
    cutoff: 7800,
    q: 1.6,
    drive: 0.34,
    send: 0.34,
    defaultNote: 76,
    color: '#0891B2',
    clipBg: '#67E8F9',
    clipBorder: '#0E7490',
    clipText: '#083344',
    clipLabel: 'Elec Violin',
  },
  viola: {
    name: 'Warm Viola',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: 0.12,
    pitch: 0,
    cutoff: 4800,
    q: 1.1,
    drive: 0.05,
    send: 0.4,
    defaultNote: 67,
    color: '#0D9488',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#042F2E',
    clipLabel: 'Warm Viola',
  },
  cello: {
    name: 'Deep Cello',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.84,
    pan: 0.08,
    pitch: 0,
    cutoff: 3200,
    q: 1.1,
    drive: 0.06,
    send: 0.42,
    defaultNote: 55,
    color: '#0F766E',
    clipBg: '#5EEAD4',
    clipBorder: '#0F766E',
    clipText: '#042F2E',
    clipLabel: 'Deep Cello',
  },
  pizzicato: {
    name: 'Pizzicato Strings',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.82,
    pan: -0.06,
    pitch: 0,
    cutoff: 6000,
    q: 1.1,
    drive: 0.04,
    send: 0.3,
    defaultNote: 69,
    color: '#14B8A6',
    clipBg: '#A5F3FC',
    clipBorder: '#0D9488',
    clipText: '#042F2E',
    clipLabel: 'Pizzicato',
  },
  // ==================== NEW BRASS & WOODWINDS (7) ====================
  trumpet: {
    name: 'Bright Trumpet',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.1,
    pitch: 0,
    cutoff: 6200,
    q: 1.6,
    drive: 0.14,
    send: 0.28,
    defaultNote: 72,
    color: '#16A34A',
    clipBg: '#86EFAC',
    clipBorder: '#15803D',
    clipText: '#052E16',
    clipLabel: 'Trumpet',
  },
  trombone: {
    name: 'Warm Trombone',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.82,
    pan: -0.1,
    pitch: 0,
    cutoff: 3600,
    q: 1.4,
    drive: 0.14,
    send: 0.28,
    defaultNote: 55,
    color: '#15803D',
    clipBg: '#86EFAC',
    clipBorder: '#166534',
    clipText: '#052E16',
    clipLabel: 'Trombone',
  },
  frenchHorn: {
    name: 'Epic French Horn',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: -0.12,
    pitch: 0,
    cutoff: 3200,
    q: 1.2,
    drive: 0.1,
    send: 0.44,
    defaultNote: 60,
    color: '#047857',
    clipBg: '#6EE7B7',
    clipBorder: '#047857',
    clipText: '#022C22',
    clipLabel: 'French Horn',
  },
  clarinet: {
    name: 'Woody Clarinet',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.06,
    pitch: 0,
    cutoff: 4400,
    q: 1.2,
    drive: 0.04,
    send: 0.3,
    defaultNote: 69,
    color: '#059669',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#022C22',
    clipLabel: 'Clarinet',
  },
  oboe: {
    name: 'Expressive Oboe',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.76,
    pan: 0.08,
    pitch: 0,
    cutoff: 5200,
    q: 1.7,
    drive: 0.06,
    send: 0.34,
    defaultNote: 72,
    color: '#10B981',
    clipBg: '#A7F3D0',
    clipBorder: '#059669',
    clipText: '#022C22',
    clipLabel: 'Oboe',
  },
  panFlute: {
    name: 'Andean Pan Flute',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: 0.06,
    pitch: 0,
    cutoff: 5600,
    q: 1.1,
    drive: 0.02,
    send: 0.42,
    defaultNote: 76,
    color: '#2DD4BF',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#042F2E',
    clipLabel: 'Pan Flute',
  },
  harmonica: {
    name: 'Blues Harmonica',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.06,
    pitch: 0,
    cutoff: 5400,
    q: 1.9,
    drive: 0.24,
    send: 0.24,
    defaultNote: 69,
    color: '#65A30D',
    clipBg: '#D9F99D',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Harmonica',
  },
  // ==================== NEW PLUCKED, MALLETS & WORLD (7) ====================
  sitar: {
    name: 'Exotic Sitar',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.1,
    pitch: 0,
    cutoff: 7600,
    q: 2.2,
    drive: 0.24,
    send: 0.34,
    defaultNote: 64,
    color: '#84CC16',
    clipBg: '#D9F99D',
    clipBorder: '#65A30D',
    clipText: '#1A2E05',
    clipLabel: 'Sitar',
  },
  banjo: {
    name: 'Country Banjo',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.12,
    pitch: 0,
    cutoff: 7800,
    q: 1.8,
    drive: 0.14,
    send: 0.18,
    defaultNote: 67,
    color: '#65A30D',
    clipBg: '#BEF264',
    clipBorder: '#4D7C0F',
    clipText: '#1A2E05',
    clipLabel: 'Banjo',
  },
  ukulele: {
    name: 'Bright Ukulele',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: 0.1,
    pitch: 0,
    cutoff: 7200,
    q: 1.1,
    drive: 0.04,
    send: 0.22,
    defaultNote: 72,
    color: '#22C55E',
    clipBg: '#BBF7D0',
    clipBorder: '#16A34A',
    clipText: '#052E16',
    clipLabel: 'Ukulele',
  },
  steelDrum: {
    name: 'Caribbean Steel Drum',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.8,
    pan: 0.08,
    pitch: 0,
    cutoff: 8200,
    q: 1.3,
    drive: 0.08,
    send: 0.28,
    defaultNote: 72,
    color: '#00C853',
    clipBg: '#86EFAC',
    clipBorder: '#00B248',
    clipText: '#052E16',
    clipLabel: 'Steel Drum',
  },
  vibraphone: {
    name: 'Jazz Vibraphone',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: -0.08,
    pitch: 0,
    cutoff: 8800,
    q: 0.9,
    drive: 0.02,
    send: 0.38,
    defaultNote: 72,
    color: '#14B8A6',
    clipBg: '#99F6E4',
    clipBorder: '#0D9488',
    clipText: '#042F2E',
    clipLabel: 'Vibraphone',
  },
  xylophone: {
    name: 'Bright Xylophone',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.78,
    pan: 0.12,
    pitch: 0,
    cutoff: 9600,
    q: 1.0,
    drive: 0.04,
    send: 0.22,
    defaultNote: 76,
    color: '#34D399',
    clipBg: '#A7F3D0',
    clipBorder: '#10B981',
    clipText: '#022C22',
    clipLabel: 'Xylophone',
  },
  musicBox: {
    name: 'Soft Music Box',
    category: 'Melody & Audio',
    clipKind: 'midi',
    vol: 0.74,
    pan: 0,
    pitch: 0,
    cutoff: 11200,
    q: 0.9,
    drive: 0.0,
    send: 0.42,
    defaultNote: 79,
    color: '#06B6D4',
    clipBg: '#CFFAFE',
    clipBorder: '#06B6D4',
    clipText: '#083344',
    clipLabel: 'Music Box',
  },
  autoLevel: {
    name: 'Level (Automation)',
    category: 'Automation',
    clipKind: 'auto',
    vol: 0.85,
    pan: 0,
    pitch: 0,
    cutoff: 8000,
    q: 1.0,
    drive: 0,
    send: 0,
    defaultNote: 60,
    color: '#64748B',
    clipBg: '#E2E8F0',
    clipBorder: '#64748B',
    clipText: '#0F172A',
    clipLabel: 'Level Ducking',
  },
  autoFilter: {
    name: 'FX Filter Frequency',
    category: 'Automation',
    clipKind: 'auto',
    vol: 0.85,
    pan: 0,
    pitch: 0,
    cutoff: 8000,
    q: 1.0,
    drive: 0,
    send: 0,
    defaultNote: 60,
    color: '#475569',
    clipBg: '#CBD5E1',
    clipBorder: '#475569',
    clipText: '#0F172A',
    clipLabel: 'Frequency: FX Filter Sweep',
  },
};

export function applyPresetPattern(track: Track, preset: 'empty' | 'groove' = 'groove'): Track {
  const len = track.steps.length;
  const steps = makeEmptySteps(len, TRACK_DEFAULTS[track.type].defaultNote);

  if (preset === 'empty') {
    return {
      ...track,
      steps,
      clips: Array(track.clips.length).fill(false),
    };
  }

  // Fill with tasteful musical pattern for each beat / instrument type
  const setHit = (idx: number, note?: number, vel = 0.88) => {
    if (idx < len) {
      steps[idx] = {
        active: true,
        note: note ?? steps[idx].note,
        vel,
      };
    }
  };

  switch (track.type) {
    // ==================== DRUMS & 808 (34 UNIQUE PATTERNS) ====================
    case 'kick808':
      [
        { s: 0, n: 48, v: 0.96 },
        { s: 6, n: 48, v: 0.88 },
        { s: 10, n: 50, v: 0.92 },
        { s: 16, n: 48, v: 0.96 },
        { s: 22, n: 46, v: 0.88 },
        { s: 26, n: 48, v: 0.94 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'kick':
      [0, 8, 12, 16, 24, 30].forEach((s, i) => setHit(s, i === 5 ? 50 : 48, 0.94));
      break;
    case 'subKick':
      [0, 4, 8, 12, 16, 20, 24, 28].forEach((s) => setHit(s, 45, 0.95));
      break;
    case 'drillKick':
      [0, 6, 11, 14, 16, 22, 27, 30].forEach((s, i) => setHit(s, i % 3 === 2 ? 51 : 48, 0.96));
      break;
    case 'acousticKick':
      [0, 6, 8, 16, 22, 24, 28].forEach((s) => setHit(s, 52, 0.92));
      break;
    case 'snare':
      [
        { s: 8, n: 60, v: 0.94 },
        { s: 24, n: 60, v: 0.94 },
        { s: 30, n: 57, v: 0.64 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'acousticSnare':
      [
        { s: 8, n: 58, v: 0.92 },
        { s: 15, n: 55, v: 0.56 },
        { s: 24, n: 58, v: 0.94 },
        { s: 29, n: 56, v: 0.62 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'clap':
      [
        { s: 8, n: 62, v: 0.92 },
        { s: 14, n: 64, v: 0.64 },
        { s: 24, n: 62, v: 0.94 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'snap':
      [4, 12, 20, 28].forEach((s, i) => setHit(s, i % 2 === 0 ? 64 : 67, 0.86));
      break;
    case 'rimshot':
      [3, 6, 11, 14, 19, 22, 27, 30].forEach((s) => setHit(s, 68, 0.82));
      break;
    case 'chat':
      for (let s = 0; s < len; s += 2) {
        setHit(s, s % 8 === 6 ? 57 : 60, s % 4 === 0 ? 0.78 : 0.56);
      }
      [13, 14, 15].forEach((s, i) => setHit(s, 55 + i * 2, 0.68));
      [29, 30, 31].forEach((s, i) => setHit(s, 64 - i * 2, 0.68));
      break;
    case 'ohat':
      [6, 14, 22, 30].forEach((s, i) => setHit(s, i === 3 ? 64 : 60, 0.74));
      break;
    case 'crash':
      [0, 16].forEach((s, i) => setHit(s, i === 0 ? 60 : 62, i === 0 ? 0.88 : 0.62));
      break;
    case 'ride':
      for (let s = 0; s < len; s += 4) {
        setHit(s, 72, s % 8 === 0 ? 0.76 : 0.6);
      }
      [6, 22].forEach((s) => setHit(s, 74, 0.54));
      break;
    case 'perc':
      [3, 11, 19, 27].forEach((s, i) => setHit(s, i % 2 === 0 ? 67 : 71, 0.78));
      break;
    case 'conga':
      [
        { s: 0, n: 55, v: 0.88 },
        { s: 3, n: 57, v: 0.76 },
        { s: 6, n: 55, v: 0.82 },
        { s: 12, n: 52, v: 0.86 },
        { s: 16, n: 55, v: 0.9 },
        { s: 20, n: 59, v: 0.8 },
        { s: 26, n: 55, v: 0.84 },
        { s: 30, n: 52, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'bongo':
      [
        { s: 2, n: 64, v: 0.8 },
        { s: 5, n: 67, v: 0.76 },
        { s: 10, n: 64, v: 0.82 },
        { s: 14, n: 69, v: 0.78 },
        { s: 18, n: 64, v: 0.8 },
        { s: 23, n: 67, v: 0.74 },
        { s: 28, n: 69, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'tambourine':
      [2, 6, 8, 10, 14, 18, 22, 24, 26, 30].forEach((s) =>
        setHit(s, s % 8 === 0 ? 74 : 72, s % 8 === 0 ? 0.8 : 0.62)
      );
      break;
    case 'woodblock':
      [0, 6, 12, 19, 26, 30].forEach((s, i) => setHit(s, i % 2 === 0 ? 76 : 72, 0.8));
      break;
    case 'trianglePerc':
      [4, 14, 20, 30].forEach((s, i) => setHit(s, i === 3 ? 81 : 84, 0.64));
      break;
    case 'guiro':
      [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 27, 30].forEach((s, i) =>
        setHit(s, i % 2 === 0 ? 64 : 67, 0.72)
      );
      break;
    case 'tom808':
      [
        { s: 0, n: 48, v: 0.92 },
        { s: 6, n: 50, v: 0.86 },
        { s: 10, n: 53, v: 0.9 },
        { s: 14, n: 55, v: 0.84 },
        { s: 18, n: 50, v: 0.88 },
        { s: 24, n: 48, v: 0.94 },
        { s: 28, n: 52, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'cowbell':
      [0, 3, 6, 8, 12, 16, 19, 22, 26, 28].forEach((s, i) =>
        setHit(s, i % 3 === 0 ? 72 : 69, i % 2 === 0 ? 0.88 : 0.72)
      );
      break;
    case 'shaker':
      for (let s = 0; s < len; s++) {
        if (s % 2 === 1 || s % 4 === 0) {
          setHit(s, s % 4 === 0 ? 62 : 60, s % 4 === 0 ? 0.76 : 0.52);
        }
      }
      break;
    case 'drumKit':
      // Multi-piece drum kit across Piano Roll rows (36 Kick, 38 Snare, 42 CHat, 45 MidTom, 46 OHat, 48 Crash)
      [
        { s: 0, n: 48, v: 0.85 },
        { s: 1, n: 36, v: 0.95 },
        { s: 2, n: 42, v: 0.65 },
        { s: 4, n: 38, v: 0.88 },
        { s: 6, n: 42, v: 0.62 },
        { s: 8, n: 36, v: 0.92 },
        { s: 10, n: 36, v: 0.82 },
        { s: 12, n: 38, v: 0.9 },
        { s: 14, n: 46, v: 0.74 },
        { s: 16, n: 36, v: 0.95 },
        { s: 18, n: 42, v: 0.64 },
        { s: 20, n: 38, v: 0.88 },
        { s: 22, n: 42, v: 0.62 },
        { s: 24, n: 36, v: 0.92 },
        { s: 26, n: 45, v: 0.74 },
        { s: 28, n: 38, v: 0.92 },
        { s: 30, n: 46, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'tomHigh':
      [12, 13, 28].forEach((s, i) => setHit(s, i === 2 ? 59 : 55, 0.86));
      break;
    case 'tomMid':
      [14, 29, 30].forEach((s, i) => setHit(s, i === 0 ? 52 : 50, 0.88));
      break;
    case 'tomFloor':
      [0, 6, 15, 16, 22, 31].forEach((s, i) => setHit(s, i % 2 === 0 ? 43 : 45, 0.9));
      break;
    case 'timpani':
      [
        { s: 0, n: 45, v: 0.94 },
        { s: 12, n: 48, v: 0.8 },
        { s: 16, n: 43, v: 0.92 },
        { s: 28, n: 40, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'djembe':
      [
        { s: 0, n: 48, v: 0.92 },
        { s: 3, n: 58, v: 0.78 },
        { s: 6, n: 55, v: 0.84 },
        { s: 8, n: 62, v: 0.88 },
        { s: 12, n: 48, v: 0.9 },
        { s: 14, n: 55, v: 0.8 },
        { s: 16, n: 48, v: 0.94 },
        { s: 19, n: 62, v: 0.82 },
        { s: 22, n: 55, v: 0.84 },
        { s: 26, n: 58, v: 0.8 },
        { s: 30, n: 62, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'tabla':
      [
        { s: 0, n: 60, v: 0.88 },
        { s: 2, n: 64, v: 0.76 },
        { s: 4, n: 62, v: 0.82 },
        { s: 8, n: 67, v: 0.86 },
        { s: 10, n: 60, v: 0.78 },
        { s: 14, n: 65, v: 0.8 },
        { s: 16, n: 60, v: 0.9 },
        { s: 20, n: 64, v: 0.8 },
        { s: 24, n: 62, v: 0.84 },
        { s: 28, n: 67, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'cajon':
      [
        { s: 0, n: 46, v: 0.92 },
        { s: 6, n: 46, v: 0.8 },
        { s: 8, n: 62, v: 0.86 },
        { s: 14, n: 58, v: 0.76 },
        { s: 16, n: 46, v: 0.92 },
        { s: 22, n: 46, v: 0.82 },
        { s: 24, n: 62, v: 0.88 },
        { s: 30, n: 58, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'splashCymbal':
      [0, 14, 24].forEach((s, i) => setHit(s, 76 + i * 2, 0.74));
      break;
    case 'chinaCymbal':
      [0, 16, 28].forEach((s, i) => setHit(s, i === 2 ? 74 : 72, 0.82));
      break;

    // ==================== BASS & SUB (14 UNIQUE BASSLINES) ====================
    case 'sub808':
      [
        { s: 0, n: 45, v: 0.95 },
        { s: 6, n: 45, v: 0.82 },
        { s: 10, n: 43, v: 0.86 },
        { s: 16, n: 41, v: 0.94 },
        { s: 22, n: 41, v: 0.8 },
        { s: 26, n: 40, v: 0.88 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'glide808':
      [
        { s: 0, n: 45, v: 0.96 },
        { s: 6, n: 57, v: 0.86 },
        { s: 11, n: 52, v: 0.88 },
        { s: 16, n: 41, v: 0.94 },
        { s: 24, n: 55, v: 0.84 },
        { s: 28, n: 40, v: 0.9 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'acidBass':
      [
        { s: 0, n: 45, v: 0.9 },
        { s: 2, n: 45, v: 0.76 },
        { s: 4, n: 48, v: 0.86 },
        { s: 6, n: 45, v: 0.82 },
        { s: 8, n: 52, v: 0.92 },
        { s: 10, n: 45, v: 0.78 },
        { s: 12, n: 43, v: 0.88 },
        { s: 16, n: 41, v: 0.92 },
        { s: 20, n: 43, v: 0.86 },
        { s: 24, n: 48, v: 0.9 },
        { s: 28, n: 40, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'synthBass':
      for (let s = 0; s < len; s += 2) {
        const note = s < 16 ? (s % 4 === 0 ? 45 : 57) : s % 4 === 0 ? 41 : 53;
        setHit(s, note, s % 4 === 0 ? 0.9 : 0.72);
      }
      break;
    case 'slapBass':
      [
        { s: 0, n: 45, v: 0.94 },
        { s: 3, n: 57, v: 0.82 },
        { s: 6, n: 48, v: 0.88 },
        { s: 10, n: 43, v: 0.84 },
        { s: 12, n: 55, v: 0.8 },
        { s: 16, n: 41, v: 0.92 },
        { s: 19, n: 53, v: 0.82 },
        { s: 24, n: 43, v: 0.88 },
        { s: 28, n: 40, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'uprightBass':
      [
        { s: 0, n: 45, v: 0.9 },
        { s: 4, n: 48, v: 0.82 },
        { s: 8, n: 52, v: 0.86 },
        { s: 12, n: 43, v: 0.82 },
        { s: 16, n: 41, v: 0.9 },
        { s: 20, n: 45, v: 0.82 },
        { s: 24, n: 43, v: 0.86 },
        { s: 28, n: 40, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'fmBass':
      [
        { s: 0, n: 45, v: 0.92 },
        { s: 6, n: 45, v: 0.86 },
        { s: 10, n: 48, v: 0.88 },
        { s: 14, n: 43, v: 0.8 },
        { s: 18, n: 41, v: 0.9 },
        { s: 24, n: 43, v: 0.86 },
        { s: 30, n: 40, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'wobbleBass':
      [
        { s: 0, n: 40, v: 0.96 },
        { s: 12, n: 43, v: 0.9 },
        { s: 16, n: 38, v: 0.94 },
        { s: 26, n: 41, v: 0.88 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'pickedBass':
      [
        { s: 0, n: 45, v: 0.88 },
        { s: 3, n: 45, v: 0.76 },
        { s: 6, n: 48, v: 0.84 },
        { s: 10, n: 43, v: 0.84 },
        { s: 14, n: 45, v: 0.78 },
        { s: 16, n: 41, v: 0.9 },
        { s: 22, n: 43, v: 0.82 },
        { s: 26, n: 40, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'reeseBass':
      [
        { s: 0, n: 45, v: 0.94 },
        { s: 12, n: 43, v: 0.88 },
        { s: 16, n: 41, v: 0.92 },
        { s: 26, n: 40, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'tubaBass':
      [
        { s: 0, n: 45, v: 0.94 },
        { s: 8, n: 40, v: 0.84 },
        { s: 16, n: 41, v: 0.92 },
        { s: 24, n: 43, v: 0.86 },
        { s: 28, n: 45, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'cleanSub':
      [
        { s: 0, n: 48, v: 0.96 },
        { s: 10, n: 52, v: 0.86 },
        { s: 16, n: 45, v: 0.94 },
        { s: 28, n: 43, v: 0.88 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'fretlessBass':
      [
        { s: 0, n: 45, v: 0.88 },
        { s: 5, n: 48, v: 0.78 },
        { s: 8, n: 50, v: 0.86 },
        { s: 14, n: 43, v: 0.82 },
        { s: 18, n: 41, v: 0.88 },
        { s: 24, n: 45, v: 0.84 },
        { s: 28, n: 43, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'bass808Dist':
      [
        { s: 0, n: 45, v: 0.96 },
        { s: 3, n: 45, v: 0.84 },
        { s: 8, n: 52, v: 0.92 },
        { s: 14, n: 48, v: 0.86 },
        { s: 16, n: 41, v: 0.95 },
        { s: 22, n: 43, v: 0.88 },
        { s: 27, n: 50, v: 0.9 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== PIANOS, KEYS & ORGANS (10 UNIQUE PATTERNS) ====================
    case 'uprightPiano':
      [
        { s: 0, n: 60, v: 0.86 },
        { s: 4, n: 64, v: 0.78 },
        { s: 8, n: 67, v: 0.84 },
        { s: 12, n: 64, v: 0.74 },
        { s: 16, n: 57, v: 0.86 },
        { s: 20, n: 60, v: 0.78 },
        { s: 24, n: 64, v: 0.84 },
        { s: 28, n: 59, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'grandPiano':
      [
        { s: 0, n: 69, v: 0.88 },
        { s: 6, n: 72, v: 0.78 },
        { s: 10, n: 76, v: 0.82 },
        { s: 16, n: 65, v: 0.86 },
        { s: 22, n: 69, v: 0.78 },
        { s: 26, n: 72, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'epiano':
      [
        { s: 0, n: 64, v: 0.84 },
        { s: 6, n: 67, v: 0.76 },
        { s: 12, n: 71, v: 0.82 },
        { s: 16, n: 62, v: 0.82 },
        { s: 24, n: 60, v: 0.8 },
        { s: 28, n: 67, v: 0.74 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'classicKeyboard':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 3, n: 72, v: 0.78 },
        { s: 8, n: 67, v: 0.84 },
        { s: 11, n: 71, v: 0.76 },
        { s: 16, n: 65, v: 0.86 },
        { s: 20, n: 69, v: 0.8 },
        { s: 24, n: 64, v: 0.82 },
        { s: 28, n: 67, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'clavinet':
      [
        { s: 0, n: 64, v: 0.88 },
        { s: 3, n: 67, v: 0.78 },
        { s: 6, n: 64, v: 0.82 },
        { s: 10, n: 69, v: 0.84 },
        { s: 12, n: 67, v: 0.76 },
        { s: 16, n: 64, v: 0.88 },
        { s: 19, n: 71, v: 0.82 },
        { s: 24, n: 67, v: 0.84 },
        { s: 28, n: 64, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'harpsichord':
      [
        { s: 0, n: 69, v: 0.84 },
        { s: 2, n: 72, v: 0.76 },
        { s: 4, n: 76, v: 0.82 },
        { s: 6, n: 72, v: 0.74 },
        { s: 8, n: 77, v: 0.84 },
        { s: 12, n: 76, v: 0.78 },
        { s: 16, n: 68, v: 0.84 },
        { s: 20, n: 71, v: 0.78 },
        { s: 24, n: 76, v: 0.82 },
        { s: 28, n: 72, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'organ':
      [
        { s: 0, n: 64, v: 0.84 },
        { s: 8, n: 67, v: 0.8 },
        { s: 14, n: 69, v: 0.82 },
        { s: 16, n: 72, v: 0.84 },
        { s: 24, n: 67, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'pipeOrgan':
      [
        { s: 0, n: 57, v: 0.88 },
        { s: 8, n: 60, v: 0.82 },
        { s: 16, n: 64, v: 0.86 },
        { s: 24, n: 62, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'celesta':
      [
        { s: 0, n: 76, v: 0.84 },
        { s: 4, n: 79, v: 0.78 },
        { s: 8, n: 84, v: 0.86 },
        { s: 12, n: 81, v: 0.76 },
        { s: 16, n: 79, v: 0.84 },
        { s: 20, n: 76, v: 0.78 },
        { s: 24, n: 74, v: 0.82 },
        { s: 28, n: 72, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'accordion':
      [
        { s: 0, n: 60, v: 0.84 },
        { s: 6, n: 64, v: 0.78 },
        { s: 12, n: 67, v: 0.82 },
        { s: 16, n: 65, v: 0.84 },
        { s: 24, n: 62, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== VIOLIN, STRINGS & PADS (8 UNIQUE PATTERNS) ====================
    case 'violin':
      [
        { s: 0, n: 76, v: 0.88 },
        { s: 6, n: 79, v: 0.82 },
        { s: 8, n: 81, v: 0.86 },
        { s: 16, n: 76, v: 0.84 },
        { s: 20, n: 74, v: 0.78 },
        { s: 24, n: 72, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'electricViolin':
      [
        { s: 0, n: 72, v: 0.88 },
        { s: 3, n: 76, v: 0.82 },
        { s: 6, n: 79, v: 0.86 },
        { s: 10, n: 76, v: 0.8 },
        { s: 16, n: 81, v: 0.9 },
        { s: 20, n: 79, v: 0.84 },
        { s: 24, n: 76, v: 0.86 },
        { s: 28, n: 74, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'viola':
      [
        { s: 0, n: 67, v: 0.84 },
        { s: 8, n: 69, v: 0.8 },
        { s: 16, n: 64, v: 0.84 },
        { s: 24, n: 65, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'cello':
      [
        { s: 0, n: 55, v: 0.88 },
        { s: 12, n: 57, v: 0.82 },
        { s: 16, n: 52, v: 0.86 },
        { s: 28, n: 50, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'pizzicato':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 4, n: 72, v: 0.78 },
        { s: 8, n: 76, v: 0.84 },
        { s: 12, n: 72, v: 0.76 },
        { s: 16, n: 69, v: 0.88 },
        { s: 20, n: 74, v: 0.8 },
        { s: 24, n: 71, v: 0.84 },
        { s: 28, n: 67, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'strings':
      [
        { s: 0, n: 60, v: 0.8 },
        { s: 16, n: 64, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'pad':
      [
        { s: 0, n: 57, v: 0.78 },
        { s: 16, n: 53, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'choirPad':
      [
        { s: 0, n: 64, v: 0.8 },
        { s: 8, n: 67, v: 0.76 },
        { s: 16, n: 60, v: 0.78 },
        { s: 24, n: 62, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== BRASS & WOODWINDS (10 UNIQUE PATTERNS) ====================
    case 'flute':
      [
        { s: 0, n: 81, v: 0.88 },
        { s: 4, n: 79, v: 0.76 },
        { s: 8, n: 76, v: 0.84 },
        { s: 12, n: 74, v: 0.72 },
        { s: 16, n: 81, v: 0.9 },
        { s: 20, n: 83, v: 0.82 },
        { s: 24, n: 79, v: 0.85 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'saxLead':
      [
        { s: 0, n: 72, v: 0.88 },
        { s: 3, n: 75, v: 0.82 },
        { s: 6, n: 76, v: 0.84 },
        { s: 10, n: 72, v: 0.78 },
        { s: 16, n: 79, v: 0.9 },
        { s: 22, n: 75, v: 0.82 },
        { s: 26, n: 72, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'brassHit':
      [
        { s: 0, n: 57, v: 0.92 },
        { s: 6, n: 57, v: 0.84 },
        { s: 16, n: 60, v: 0.9 },
        { s: 26, n: 55, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'trumpet':
      [
        { s: 0, n: 72, v: 0.88 },
        { s: 6, n: 74, v: 0.8 },
        { s: 8, n: 76, v: 0.86 },
        { s: 16, n: 74, v: 0.84 },
        { s: 22, n: 72, v: 0.8 },
        { s: 24, n: 69, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'trombone':
      [
        { s: 0, n: 55, v: 0.88 },
        { s: 12, n: 58, v: 0.82 },
        { s: 16, n: 53, v: 0.86 },
        { s: 24, n: 55, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'frenchHorn':
      [
        { s: 0, n: 60, v: 0.86 },
        { s: 10, n: 64, v: 0.82 },
        { s: 16, n: 57, v: 0.86 },
        { s: 26, n: 60, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'clarinet':
      [
        { s: 0, n: 69, v: 0.84 },
        { s: 4, n: 72, v: 0.78 },
        { s: 8, n: 74, v: 0.82 },
        { s: 14, n: 76, v: 0.8 },
        { s: 18, n: 74, v: 0.8 },
        { s: 24, n: 71, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'oboe':
      [
        { s: 0, n: 74, v: 0.84 },
        { s: 6, n: 76, v: 0.8 },
        { s: 12, n: 72, v: 0.78 },
        { s: 18, n: 74, v: 0.82 },
        { s: 24, n: 77, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'panFlute':
      [
        { s: 0, n: 76, v: 0.84 },
        { s: 4, n: 79, v: 0.78 },
        { s: 10, n: 74, v: 0.8 },
        { s: 16, n: 72, v: 0.84 },
        { s: 22, n: 74, v: 0.78 },
        { s: 26, n: 69, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'harmonica':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 3, n: 72, v: 0.8 },
        { s: 8, n: 71, v: 0.82 },
        { s: 14, n: 67, v: 0.78 },
        { s: 16, n: 69, v: 0.86 },
        { s: 22, n: 74, v: 0.82 },
        { s: 28, n: 72, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== SYNTHS, GUITARS & PLUCKS (8 UNIQUE PATTERNS) ====================
    case 'lead':
      [
        { s: 0, n: 76, v: 0.9 },
        { s: 2, n: 72, v: 0.78 },
        { s: 6, n: 69, v: 0.86 },
        { s: 8, n: 72, v: 0.84 },
        { s: 12, n: 79, v: 0.88 },
        { s: 16, n: 76, v: 0.9 },
        { s: 22, n: 69, v: 0.86 },
        { s: 26, n: 74, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'bell':
      [
        { s: 0, n: 79, v: 0.86 },
        { s: 4, n: 76, v: 0.78 },
        { s: 8, n: 72, v: 0.82 },
        { s: 12, n: 76, v: 0.76 },
        { s: 16, n: 81, v: 0.88 },
        { s: 22, n: 79, v: 0.8 },
        { s: 28, n: 74, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'pluckSynth':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 2, n: 76, v: 0.78 },
        { s: 4, n: 72, v: 0.82 },
        { s: 6, n: 79, v: 0.78 },
        { s: 8, n: 76, v: 0.84 },
        { s: 12, n: 72, v: 0.8 },
        { s: 16, n: 65, v: 0.86 },
        { s: 20, n: 72, v: 0.8 },
        { s: 24, n: 76, v: 0.84 },
        { s: 28, n: 74, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'harp':
      [
        { s: 0, n: 69, v: 0.84 },
        { s: 2, n: 72, v: 0.78 },
        { s: 4, n: 76, v: 0.82 },
        { s: 6, n: 81, v: 0.88 },
        { s: 8, n: 76, v: 0.76 },
        { s: 12, n: 72, v: 0.8 },
        { s: 16, n: 65, v: 0.84 },
        { s: 18, n: 69, v: 0.78 },
        { s: 20, n: 72, v: 0.82 },
        { s: 22, n: 77, v: 0.88 },
        { s: 26, n: 72, v: 0.76 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'guitarPluck':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 3, n: 72, v: 0.76 },
        { s: 6, n: 76, v: 0.82 },
        { s: 10, n: 72, v: 0.74 },
        { s: 16, n: 65, v: 0.86 },
        { s: 19, n: 69, v: 0.76 },
        { s: 22, n: 72, v: 0.82 },
        { s: 26, n: 67, v: 0.78 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'elecGuitar':
      [
        { s: 0, n: 57, v: 0.9 },
        { s: 6, n: 57, v: 0.84 },
        { s: 8, n: 60, v: 0.88 },
        { s: 14, n: 55, v: 0.82 },
        { s: 16, n: 53, v: 0.92 },
        { s: 22, n: 53, v: 0.84 },
        { s: 24, n: 55, v: 0.88 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'supersaw':
      [
        { s: 0, n: 64, v: 0.9 },
        { s: 8, n: 67, v: 0.86 },
        { s: 16, n: 69, v: 0.9 },
        { s: 24, n: 62, v: 0.86 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'voxChop':
      [
        { s: 0, n: 72, v: 0.88 },
        { s: 6, n: 76, v: 0.82 },
        { s: 10, n: 79, v: 0.84 },
        { s: 16, n: 74, v: 0.86 },
        { s: 22, n: 72, v: 0.8 },
        { s: 28, n: 69, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== WORLD, MALLETS & CUSTOM (10 UNIQUE PATTERNS) ====================
    case 'marimba':
      [
        { s: 0, n: 69, v: 0.86 },
        { s: 3, n: 72, v: 0.78 },
        { s: 6, n: 76, v: 0.84 },
        { s: 10, n: 74, v: 0.78 },
        { s: 14, n: 72, v: 0.76 },
        { s: 18, n: 69, v: 0.86 },
        { s: 22, n: 67, v: 0.8 },
        { s: 26, n: 72, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'kalimba':
      [
        { s: 0, n: 74, v: 0.84 },
        { s: 4, n: 76, v: 0.78 },
        { s: 8, n: 81, v: 0.86 },
        { s: 12, n: 79, v: 0.76 },
        { s: 16, n: 76, v: 0.84 },
        { s: 20, n: 72, v: 0.78 },
        { s: 24, n: 74, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'sitar':
      [
        { s: 0, n: 64, v: 0.88 },
        { s: 4, n: 65, v: 0.8 },
        { s: 8, n: 69, v: 0.86 },
        { s: 12, n: 71, v: 0.82 },
        { s: 16, n: 72, v: 0.88 },
        { s: 22, n: 69, v: 0.8 },
        { s: 26, n: 65, v: 0.84 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'banjo':
      [
        { s: 0, n: 67, v: 0.86 },
        { s: 2, n: 71, v: 0.78 },
        { s: 4, n: 74, v: 0.82 },
        { s: 6, n: 79, v: 0.84 },
        { s: 8, n: 74, v: 0.78 },
        { s: 12, n: 71, v: 0.8 },
        { s: 16, n: 67, v: 0.86 },
        { s: 20, n: 72, v: 0.82 },
        { s: 24, n: 74, v: 0.84 },
        { s: 28, n: 71, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'ukulele':
      [
        { s: 0, n: 72, v: 0.84 },
        { s: 4, n: 76, v: 0.78 },
        { s: 6, n: 79, v: 0.82 },
        { s: 12, n: 76, v: 0.76 },
        { s: 16, n: 77, v: 0.84 },
        { s: 20, n: 74, v: 0.78 },
        { s: 24, n: 72, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'steelDrum':
      [
        { s: 0, n: 72, v: 0.86 },
        { s: 3, n: 76, v: 0.8 },
        { s: 6, n: 79, v: 0.84 },
        { s: 10, n: 76, v: 0.78 },
        { s: 14, n: 74, v: 0.8 },
        { s: 18, n: 72, v: 0.86 },
        { s: 22, n: 74, v: 0.8 },
        { s: 26, n: 71, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'vibraphone':
      [
        { s: 0, n: 72, v: 0.82 },
        { s: 6, n: 76, v: 0.78 },
        { s: 12, n: 79, v: 0.84 },
        { s: 18, n: 74, v: 0.8 },
        { s: 24, n: 77, v: 0.82 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'xylophone':
      [
        { s: 0, n: 76, v: 0.86 },
        { s: 2, n: 79, v: 0.78 },
        { s: 4, n: 81, v: 0.84 },
        { s: 8, n: 84, v: 0.86 },
        { s: 12, n: 81, v: 0.78 },
        { s: 16, n: 79, v: 0.84 },
        { s: 20, n: 76, v: 0.8 },
        { s: 24, n: 74, v: 0.84 },
        { s: 28, n: 72, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'musicBox':
      [
        { s: 0, n: 81, v: 0.82 },
        { s: 6, n: 79, v: 0.76 },
        { s: 12, n: 76, v: 0.8 },
        { s: 16, n: 77, v: 0.82 },
        { s: 22, n: 76, v: 0.76 },
        { s: 28, n: 72, v: 0.8 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;
    case 'customBeat':
      [
        { s: 0, n: 69, v: 0.9 },
        { s: 4, n: 72, v: 0.84 },
        { s: 8, n: 76, v: 0.88 },
        { s: 16, n: 69, v: 0.9 },
      ].forEach(({ s, n, v }) => setHit(s, n, v));
      break;

    // ==================== FX & TEXTURES (4 UNIQUE PATTERNS) ====================
    case 'vinylCrackle':
      [0, 8, 16, 24].forEach((s) => setHit(s, 60, 0.56));
      break;
    case 'subDrop':
      setHit(0, 45, 0.94);
      break;
    case 'airSweep':
      setHit(16, 68, 0.76);
      break;
    case 'fx':
      setHit(0, 64, 0.72);
      break;
    case 'autoLevel':
    case 'autoFilter':
      break;
  }

  // Activate bars 1..8 by default so user can hear the added groove immediately
  const clips = Array(track.clips.length)
    .fill(false)
    .map((_, idx) => idx < 8);

  return { ...track, steps, clips };
}

export function createTrack(
  type: TrackType,
  options?: {
    customName?: string;
    stepCount?: 16 | 32;
    totalBars?: number;
    preset?: 'empty' | 'groove';
    activateSpan?: { startBar: number; lengthBars: number };
  }
): Track {
  const cfg = TRACK_DEFAULTS[type] || TRACK_DEFAULTS.kick808;
  const stepCount = options?.stepCount ?? 32;
  const totalBars = options?.totalBars ?? DEFAULT_TOTAL_BARS;
  const preset = options?.preset ?? 'groove';

  const base: Track = {
    id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: options?.customName || cfg.name,
    type,
    category: cfg.category,
    clipKind: cfg.clipKind,
    color: cfg.color,
    clipBg: cfg.clipBg,
    clipBorder: cfg.clipBorder,
    clipText: cfg.clipText,
    clipLabel: cfg.clipLabel,
    vol: cfg.vol,
    pan: cfg.pan,
    pitch: cfg.pitch,
    cutoff: cfg.cutoff,
    q: cfg.q,
    drive: cfg.drive,
    send: cfg.send,
    muted: false,
    solo: false,
    clips: Array(totalBars).fill(false),
    steps: makeEmptySteps(stepCount, cfg.defaultNote),
    customSynth: type === 'customBeat' ? { ...DEFAULT_CUSTOM_SYNTH } : undefined,
    automationPoints:
      type === 'autoLevel'
        ? [
            { bar: 0, value: 0.35 },
            { bar: 4, value: 0.85 },
            { bar: 8, value: 0.35 },
            { bar: 12, value: 0.85 },
            { bar: 16, value: 0.55 },
            { bar: 24, value: 0.85 },
            { bar: 32, value: 0.4 },
            { bar: 36, value: 0.85 },
          ]
        : type === 'autoFilter'
          ? [
              { bar: 0, value: 0.2 },
              { bar: 16, value: 0.78 },
              { bar: 24, value: 0.28 },
              { bar: 36, value: 0.82 },
            ]
          : undefined,
  };

  const result = applyPresetPattern(base, preset);
  if (options?.activateSpan) {
    const start = Math.max(0, Math.min(totalBars - 1, options.activateSpan.startBar));
    const end = Math.min(totalBars, start + Math.max(1, options.activateSpan.lengthBars));
    const nextClips = [...result.clips];
    for (let b = start; b < end; b++) {
      nextClips[b] = true;
    }
    return { ...result, clips: nextClips };
  }
  return result;
}

export function resizeTrackSteps(track: Track, newCount: 16 | 32): Track {
  if (track.steps.length === newCount) return track;
  if (track.steps.length < newCount) {
    const extra: StepCell[] = Array.from({ length: newCount - track.steps.length }, (_, idx) => {
      const src = track.steps[idx % Math.max(1, track.steps.length)];
      return src ? { ...src } : { active: false, vel: 0.85, note: 60 };
    });
    return { ...track, steps: [...track.steps, ...extra] };
  }
  return { ...track, steps: track.steps.slice(0, newCount) };
}

export function toggleClipRange(clips: boolean[], startBar: number, spanBars = 4): boolean[] {
  const next = [...clips];
  const end = Math.min(next.length, startBar + spanBars);
  const currentlyActive = Boolean(next[startBar]);
  for (let b = startBar; b < end; b++) {
    next[b] = !currentlyActive;
  }
  return next;
}

export function moveClipSpan(
  clips: boolean[],
  fromStartBar: number,
  lengthBars: number,
  toStartBar: number
): boolean[] {
  const total = clips.length;
  if (total === 0 || lengthBars <= 0) return clips;
  const clampedTarget = Math.max(0, Math.min(total - lengthBars, Math.round(toStartBar)));
  if (clampedTarget === fromStartBar) return clips;

  const next = [...clips];
  for (let b = fromStartBar; b < Math.min(total, fromStartBar + lengthBars); b++) {
    next[b] = false;
  }
  for (let b = clampedTarget; b < Math.min(total, clampedTarget + lengthBars); b++) {
    next[b] = true;
  }
  return next;
}

export function clampSubdivide(value?: number): 1 | 2 | 3 | 4 {
  if (!Number.isFinite(value)) return 1;
  const rounded = Math.round(value as number);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  return 4;
}

export function clampChance(value?: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(0.1, Math.min(1, Math.round((value as number) * 100) / 100));
}

export interface TimelineClipSpan {
  startBar: number;
  lengthBars: number;
}

export function groupClipsIntoSpans(clips: boolean[], clipSplits?: number[]): TimelineClipSpan[] {
  const splitSet = new Set(clipSplits || []);
  const spans: TimelineClipSpan[] = [];
  let i = 0;
  while (i < clips.length) {
    if (clips[i]) {
      const start = i;
      i++;
      while (i < clips.length && clips[i] && i - start < 8 && !splitSet.has(i)) {
        i++;
      }
      spans.push({ startBar: start, lengthBars: i - start });
    } else {
      i++;
    }
  }
  return spans;
}

export function splitClipSpanAt(
  clips: boolean[],
  clipSplits: number[] | undefined,
  startBar: number,
  lengthBars: number,
  splitBar?: number
): { clipSplits: number[]; left: TimelineClipSpan; right: TimelineClipSpan } | null {
  if (lengthBars < 2) return null;
  const minBar = startBar + 1;
  const maxBar = startBar + lengthBars - 1;
  const cutBar =
    typeof splitBar === 'number' && splitBar >= minBar && splitBar <= maxBar
      ? splitBar
      : startBar + Math.floor(lengthBars / 2);

  if (!clips[cutBar - 1] || !clips[cutBar]) return null;
  const spanEnd = startBar + lengthBars;
  const extraBreaks = [cutBar];
  if (spanEnd < clips.length && clips[spanEnd]) extraBreaks.push(spanEnd);
  if (startBar > 0 && clips[startBar - 1]) extraBreaks.push(startBar);
  const nextSplits = Array.from(new Set([...(clipSplits || []), ...extraBreaks])).sort((a, b) => a - b);
  return {
    clipSplits: nextSplits,
    left: { startBar, lengthBars: cutBar - startBar },
    right: { startBar: cutBar, lengthBars: spanEnd - cutBar },
  };
}

export function duplicateClipSpanRight(
  clips: boolean[],
  clipSplits: number[] | undefined,
  startBar: number,
  lengthBars: number
): { clips: boolean[]; clipSplits: number[]; newStartBar: number } | null {
  const total = clips.length;
  const targetStart = startBar + lengthBars;
  const targetEnd = targetStart + lengthBars;
  if (targetEnd > total) return null;
  const nextClips = [...clips];
  for (let b = targetStart; b < targetEnd; b++) {
    nextClips[b] = true;
  }
  const extraBreaks = [targetStart];
  if (targetEnd < total && nextClips[targetEnd]) extraBreaks.push(targetEnd);
  const nextSplits = Array.from(new Set([...(clipSplits || []), ...extraBreaks])).sort((a, b) => a - b);
  return { clips: nextClips, clipSplits: nextSplits, newStartBar: targetStart };
}

export function clampPlaySectionRange(
  startBar: number,
  endBar: number,
  totalBars: number
): { startBar: number; endBar: number } {
  const maxIdx = Math.max(0, totalBars - 1);
  const s = Math.max(0, Math.min(maxIdx, Math.round(startBar)));
  const e = Math.max(s, Math.min(maxIdx, Math.round(endBar)));
  return { startBar: s, endBar: e };
}

export function movePianoNote(
  steps: StepCell[],
  fromStep: number,
  toStep: number,
  toMidi: number
): StepCell[] {
  if (fromStep < 0 || fromStep >= steps.length || toStep < 0 || toStep >= steps.length) {
    return steps;
  }
  const source = steps[fromStep];
  if (!source || !source.active) return steps;

  const next = steps.map((s) => ({ ...s }));
  const clampedMidi = Math.max(36, Math.min(84, Math.round(toMidi)));
  const vel = source.vel;
  const subdivide = source.subdivide;
  const chance = source.chance;
  next[fromStep] = { active: false, vel: source.vel, note: source.note };
  next[toStep] = {
    active: true,
    note: clampedMidi,
    vel,
    ...(subdivide && subdivide > 1 ? { subdivide: clampSubdivide(subdivide) } : {}),
    ...(typeof chance === 'number' && chance < 1 ? { chance: clampChance(chance) } : {}),
  };
  return next;
}

export function setPianoNoteSubdivide(
  steps: StepCell[],
  stepIdx: number,
  subdivide: 1 | 2 | 3 | 4
): StepCell[] {
  if (stepIdx < 0 || stepIdx >= steps.length) return steps;
  const source = steps[stepIdx];
  if (!source || !source.active) return steps;
  const safeDiv = clampSubdivide(subdivide);
  const next = steps.map((s) => ({ ...s }));
  next[stepIdx] = { ...source, subdivide: safeDiv };
  return next;
}

export function updatePianoNoteProps(
  steps: StepCell[],
  stepIdx: number,
  patch: Partial<Pick<StepCell, 'vel' | 'note' | 'subdivide' | 'chance'>>
): StepCell[] {
  if (stepIdx < 0 || stepIdx >= steps.length) return steps;
  const source = steps[stepIdx];
  if (!source || !source.active) return steps;
  const next = steps.map((s) => ({ ...s }));
  next[stepIdx] = {
    ...source,
    ...(patch.vel !== undefined ? { vel: Math.max(0.1, Math.min(1, Number(patch.vel))) } : {}),
    ...(patch.note !== undefined ? { note: Math.max(36, Math.min(84, Math.round(patch.note))) } : {}),
    ...(patch.subdivide !== undefined ? { subdivide: clampSubdivide(patch.subdivide) } : {}),
    ...(patch.chance !== undefined ? { chance: clampChance(patch.chance) } : {}),
  };
  return next;
}

export function duplicatePianoNoteToNext(
  steps: StepCell[],
  stepIdx: number,
  stepCount: 16 | 32
): { steps: StepCell[]; newStepIdx: number } | null {
  const source = steps[stepIdx];
  if (!source || !source.active) return null;
  const newStepIdx = (stepIdx + 1) % stepCount;
  if (newStepIdx === stepIdx) return null;
  const next = steps.map((s) => ({ ...s }));
  next[newStepIdx] = { ...source, active: true };
  return { steps: next, newStepIdx };
}

export function fillStepRoll(
  steps: StepCell[],
  startStep: number,
  midi: number,
  count: number,
  subdivide: 1 | 2 | 3 | 4,
  stepCount: 16 | 32
): StepCell[] {
  const safeDiv = clampSubdivide(subdivide);
  const safeMidi = Math.max(36, Math.min(84, Math.round(midi)));
  const sourceVel = steps[startStep]?.vel ?? 0.85;
  const next = steps.map((s) => ({ ...s }));
  for (let i = 0; i < count; i++) {
    const idx = (startStep + i) % stepCount;
    next[idx] = {
      active: true,
      note: safeMidi,
      vel: Math.max(0.55, Math.min(1, sourceVel * (0.8 + 0.2 * (i / Math.max(1, count - 1))))),
      subdivide: safeDiv,
    };
  }
  return next;
}

export function shiftPatternSteps(
  steps: StepCell[],
  direction: -1 | 1,
  stepCount: 16 | 32
): StepCell[] {
  const next = steps.map((s) => ({ ...s }));
  for (let i = 0; i < stepCount; i++) {
    const srcIdx = (i - direction + stepCount) % stepCount;
    if (steps[srcIdx]) {
      next[i] = { ...steps[srcIdx] };
    }
  }
  return next;
}

export function reversePatternSteps(steps: StepCell[], stepCount: 16 | 32): StepCell[] {
  const next = steps.map((s) => ({ ...s }));
  for (let i = 0; i < stepCount; i++) {
    const srcIdx = stepCount - 1 - i;
    if (steps[srcIdx]) {
      next[i] = { ...steps[srcIdx] };
    }
  }
  return next;
}

export function humanizePatternVelocity(steps: StepCell[], stepCount: 16 | 32): StepCell[] {
  return steps.map((s, idx) => {
    if (!s.active || idx >= stepCount) return { ...s };
    const beatAccent = idx % 4 === 0 ? 0.94 : idx % 2 === 0 ? 0.82 : 0.7;
    const wave = ((idx * 37) % 13 - 6) * 0.015;
    const nextVel = Math.max(0.35, Math.min(1, Math.round((beatAccent + wave) * 100) / 100));
    return { ...s, vel: nextVel };
  });
}

export function clampPianoZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(0.6, Math.min(2.2, Math.round(zoom * 10) / 10));
}

export function generateTrackTypeMotif(
  track: Track,
  scaleRoot: number,
  scaleType: ScaleType,
  stepCount: 16 | 32
): StepCell[] {
  const intervals = SCALES[scaleType] || SCALES.minor;
  const buildScaleNotes = (minMidi: number, maxMidi: number): number[] => {
    const out: number[] = [];
    for (let m = minMidi; m <= maxMidi; m++) {
      if (isNoteInScale(m % 12, scaleRoot, scaleType)) out.push(m);
    }
    return out.length > 0 ? out : [60 + scaleRoot];
  };

  const hashType = Array.from(track.type).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (track.type === 'drumKit') {
    const hits: Array<{ s: number; n: number; v: number }> = [
      { s: 0, n: 48, v: 0.86 },
      { s: 2, n: 42, v: 0.65 },
      { s: 4, n: 38, v: 0.9 },
      { s: 6, n: 42, v: 0.62 },
      { s: 7, n: 36, v: 0.84 },
      { s: 10, n: 36, v: 0.92 },
      { s: 12, n: 39, v: 0.86 },
      { s: 14, n: 46, v: 0.75 },
      { s: 16, n: 36, v: 0.95 },
      { s: 18, n: 42, v: 0.64 },
      { s: 20, n: 38, v: 0.9 },
      { s: 22, n: 47, v: 0.74 },
      { s: 24, n: 36, v: 0.92 },
      { s: 26, n: 45, v: 0.76 },
      { s: 28, n: 38, v: 0.92 },
      { s: 30, n: 41, v: 0.8 },
    ];
    return Array.from({ length: stepCount }, (_, idx) => {
      const h = hits.find((item) => item.s === idx);
      return h ? { active: true, note: h.n, vel: h.v } : { active: false, note: 36, vel: 0.85 };
    });
  }

  if (track.category === 'Drums & 808') {
    const home = TRACK_DEFAULTS[track.type]?.defaultNote ?? 60;
    const isKick = ['kick808', 'kick', 'subKick', 'drillKick', 'acousticKick'].includes(track.type);
    const isSnare = ['snare', 'acousticSnare', 'clap', 'snap'].includes(track.type);
    const isHat = ['chat', 'ohat', 'shaker', 'tambourine', 'ride'].includes(track.type);
    const stepSet = isKick
      ? [0, 3, 10, 16, 22, 26]
      : isSnare
        ? [4, 12, 20, 28, 30]
        : isHat
          ? [0, 2, 4, 6, 8, 10, 11, 14, 16, 18, 20, 22, 24, 26, 29, 31]
          : [0, 3, 6, 11, 14, 16, 19, 24, 27, 30];
    return Array.from({ length: stepCount }, (_, idx) => {
      if (!stepSet.includes(idx % stepCount)) {
        return { active: false, note: home, vel: 0.85 };
      }
      const pitchShift = ((idx + hashType) % 5) - 2;
      const n = Math.max(36, Math.min(84, home + (isKick ? pitchShift : pitchShift * 2)));
      return { active: true, note: n, vel: idx % 4 === 0 ? 0.92 : 0.76 };
    });
  }

  if (track.category === 'Bass & Sub') {
    const bassNotes = buildScaleNotes(36, 55);
    const root = bassNotes.find((n) => n % 12 === scaleRoot) ?? bassNotes[0];
    const fifth = bassNotes.find((n) => n > root && (n - root) % 12 === 7) ?? bassNotes[Math.min(2, bassNotes.length - 1)];
    const bassSteps = hashType % 2 === 0 ? [0, 6, 10, 16, 22, 26, 30] : [0, 3, 8, 12, 16, 20, 24, 28];
    return Array.from({ length: stepCount }, (_, idx) => {
      if (!bassSteps.includes(idx % stepCount)) {
        return { active: false, note: root, vel: 0.85 };
      }
      const n =
        idx % 16 === 0
          ? root
          : idx % 8 === 0
            ? fifth
            : bassNotes[(idx + hashType) % bassNotes.length];
      return { active: true, note: n, vel: idx % 8 === 0 ? 0.94 : 0.82 };
    });
  }

  // Melody & Audio divided by instrument register & rhythm style
  const isLowMelodic = ['cello', 'trombone', 'frenchHorn', 'elecGuitar', 'pipeOrgan', 'accordion'].includes(track.type);
  const isHighMelodic = ['flute', 'violin', 'electricViolin', 'celesta', 'musicBox', 'xylophone', 'panFlute'].includes(track.type);
  const isSustained = ['strings', 'pad', 'choirPad', 'pipeOrgan', 'accordion', 'cello', 'frenchHorn'].includes(track.type);
  const notes = buildScaleNotes(
    isLowMelodic ? 48 : isHighMelodic ? 67 : 57,
    isLowMelodic ? 67 : isHighMelodic ? 84 : 79
  );
  const motifSteps = isSustained
    ? [0, 8, 16, 24]
    : hashType % 3 === 0
      ? [0, 2, 4, 8, 12, 16, 18, 22, 26]
      : hashType % 3 === 1
        ? [0, 3, 6, 10, 16, 19, 24, 28]
        : [0, 2, 6, 8, 14, 16, 20, 24, 30];

  return Array.from({ length: stepCount }, (_, idx) => {
    if (!motifSteps.includes(idx % stepCount)) {
      return { active: false, note: notes[0], vel: 0.84 };
    }
    const pick = notes[(idx * 2 + hashType + intervals.length) % notes.length];
    return { active: true, note: pick, vel: idx % 4 === 0 ? 0.9 : 0.78 };
  });
}

export function validateBeatProject(raw: unknown): BeatProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<BeatProject>;
  if (!Array.isArray(obj.tracks)) return null;

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `beat_${Date.now().toString(36)}`,
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'Untitled Beat',
    genre: typeof obj.genre === 'string' && obj.genre.trim() ? obj.genre.trim() : 'Custom',
    bpm: clampBpm(Number(obj.bpm) || 122),
    swing: clampSwing(Number(obj.swing) || 14),
    stepCount: obj.stepCount === 32 ? 32 : 16,
    totalBars: Number(obj.totalBars) > 0 ? Number(obj.totalBars) : DEFAULT_TOTAL_BARS,
    scaleRoot: Number.isFinite(Number(obj.scaleRoot)) ? Number(obj.scaleRoot) % 12 : 9,
    scaleType: obj.scaleType && obj.scaleType in SCALES ? obj.scaleType : 'minor',
    master: { ...DEFAULT_MASTER, ...(obj.master || {}) },
    tracks: obj.tracks,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    author: typeof obj.author === 'string' ? obj.author : undefined,
  };
}
