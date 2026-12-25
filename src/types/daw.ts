export type TrackType =
  // Drums & 808 (34)
  | 'kick808'
  | 'kick'
  | 'subKick'
  | 'drillKick'
  | 'acousticKick'
  | 'snare'
  | 'acousticSnare'
  | 'clap'
  | 'snap'
  | 'rimshot'
  | 'chat'
  | 'ohat'
  | 'crash'
  | 'ride'
  | 'perc'
  | 'tom808'
  | 'cowbell'
  | 'shaker'
  | 'conga'
  | 'bongo'
  | 'tambourine'
  | 'woodblock'
  | 'trianglePerc'
  | 'guiro'
  | 'drumKit'
  | 'tomHigh'
  | 'tomMid'
  | 'tomFloor'
  | 'timpani'
  | 'djembe'
  | 'tabla'
  | 'cajon'
  | 'splashCymbal'
  | 'chinaCymbal'
  // Bass & Sub (14)
  | 'sub808'
  | 'glide808'
  | 'pickedBass'
  | 'reeseBass'
  | 'acidBass'
  | 'synthBass'
  | 'slapBass'
  | 'uprightBass'
  | 'fmBass'
  | 'wobbleBass'
  | 'tubaBass'
  | 'cleanSub'
  | 'fretlessBass'
  | 'bass808Dist'
  // Melody & Audio (50)
  | 'flute'
  | 'strings'
  | 'lead'
  | 'bell'
  | 'pad'
  | 'epiano'
  | 'grandPiano'
  | 'uprightPiano'
  | 'classicKeyboard'
  | 'clavinet'
  | 'harpsichord'
  | 'pipeOrgan'
  | 'celesta'
  | 'accordion'
  | 'violin'
  | 'electricViolin'
  | 'viola'
  | 'cello'
  | 'pizzicato'
  | 'guitarPluck'
  | 'elecGuitar'
  | 'marimba'
  | 'kalimba'
  | 'organ'
  | 'saxLead'
  | 'trumpet'
  | 'trombone'
  | 'frenchHorn'
  | 'clarinet'
  | 'oboe'
  | 'panFlute'
  | 'harmonica'
  | 'sitar'
  | 'banjo'
  | 'ukulele'
  | 'steelDrum'
  | 'vibraphone'
  | 'xylophone'
  | 'musicBox'
  | 'choirPad'
  | 'harp'
  | 'supersaw'
  | 'voxChop'
  | 'pluckSynth'
  | 'brassHit'
  | 'vinylCrackle'
  | 'subDrop'
  | 'airSweep'
  | 'fx'
  | 'customBeat'
  // Automation (2)
  | 'autoLevel'
  | 'autoFilter';

export type ClipKind = 'drum' | 'midi' | 'audio' | 'auto';

export type TrackCategory = 'Drums & 808' | 'Bass & Sub' | 'Melody & Audio' | 'Automation';

export type CustomWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';

export interface CustomSynthSettings {
  waveform: CustomWaveform;
  punch: number;
  decay: number;
  detune: number;
}

export interface StepCell {
  active: boolean;
  vel: number;
  note: number;
  /** Number of rapid sub-hits inside this step block (1 to 4 max). */
  subdivide?: 1 | 2 | 3 | 4;
  /** Trigger probability from 0.25 to 1.0 (default 1.0). */
  chance?: number;
}

export interface AutomationPoint {
  bar: number; // 0..totalBars
  value: number; // 0..1
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  category: TrackCategory;
  clipKind: ClipKind;
  color: string;
  clipBg: string;
  clipBorder: string;
  clipText: string;
  clipLabel: string;
  vol: number;
  pan: number;
  pitch: number;
  cutoff: number;
  q: number;
  drive: number;
  send: number;
  muted: boolean;
  solo: boolean;
  clips: boolean[]; // per-bar presence in timeline (e.g. 48 bars)
  clipSplits?: number[]; // bar indices where a split cut separates adjacent clips
  steps: StepCell[]; // 16 or 32 step pattern
  automationPoints?: AutomationPoint[];
  customSynth?: CustomSynthSettings;
}

export interface MasterParams {
  vol: number;
  hpf: number;
  lpf: number;
  delayMix: number;
  reverbMix: number;
  drive: number;
}

export interface BeatProject {
  id: string;
  title: string;
  genre: string;
  bpm: number;
  swing: number;
  stepCount: 16 | 32;
  totalBars: number;
  scaleRoot: number;
  scaleType: ScaleType;
  master: MasterParams;
  tracks: Track[];
  updatedAt: string;
  author?: string;
}

export type ScaleType = 'minor' | 'harmonicMinor' | 'dorian' | 'major' | 'chromatic';

export type MainNavTab = 'home' | 'studio' | 'user';

export type MenuSection =
  | 'theme'
  | 'gallery'
  | 'packs'
  | 'templates'
  | 'settings';

export type ThemeId = 'emerald-mint' | 'dark-obsidian' | 'midnight-jade' | 'warm-studio';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  accent: string;
  surfacePreview: string;
  textPreview: string;
}

export interface UserProfile {
  displayName: string;
  handle: string;
  role: string;
  bio: string;
  favoriteGenre: string;
  defaultBpm: number;
  countInMetronome: boolean;
  autoSaveGallery: boolean;
}

export type StudioDrawerPanel = 'none' | 'mixer' | 'fx' | 'pianoroll' | 'sequencer' | 'layers';
