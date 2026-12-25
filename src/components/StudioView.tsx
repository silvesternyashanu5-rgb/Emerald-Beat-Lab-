import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Drum,
  GripHorizontal,
  Guitar,
  Layers,
  Lightbulb,
  MoreHorizontal,
  MoreVertical,
  Music2,
  Pause,
  Piano,
  Play,
  Plus,
  Repeat,
  RotateCw,
  Save,
  Scissors,
  Sliders,
  Trash2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  MasterParams,
  ScaleType,
  StudioDrawerPanel,
  Track,
  TrackType,
} from '../types/daw';
import {
  clampBpm,
  clampPlaySectionRange,
  clampSwing,
  duplicateClipSpanRight,
  getStepDurationSec,
  getStepSwingOffsetSec,
  groupClipsIntoSpans,
  moveClipSpan,
  splitClipSpanAt,
  toggleClipRange,
} from '../utils/dawLogic';
import { audioEngine } from '../audio/BeatAudioEngine';
import { SOUND_CATALOG } from '../data/soundCatalog';
import { AddTrackModal } from './AddTrackModal';
import {
  FxPanel,
  LayersPanel,
  MixerPanel,
  PianoRollPanel,
  SaveExportModal,
  SequencerPanel,
  StudioCoachModal,
} from './StudioSubPanels';
import { FullscreenButton } from './FullscreenButton';
import emeraldLogo from '../assets/images/emerald_square_logo_1797840802885.jpg';

interface StudioViewProps {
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
  onOpenMenu: () => void;
  onExitStudio: () => void;
  onSetBpm: (bpm: number) => void;
  onSetSwing: (swing: number) => void;
  onSetStepCount: (count: 16 | 32) => void;
  onChangeScale: (root: number, scale: ScaleType) => void;
  onUpdateMaster: (patch: Partial<MasterParams>) => void;
  onAddTrack: (type: TrackType, preset: 'groove' | 'empty') => void;
  onCreateCustomTrack: (type?: TrackType, startBar?: number) => string;
  onUpdateTrack: (id: string, patch: Partial<Track>) => void;
  onDuplicateTrack: (id: string) => void;
  onDeleteTrack: (id: string) => void;
  onClearAllTracks: () => void;
  onSaveToGallery: (title: string, genre: string) => void;
  onImportProjectFile: (file: File) => void;
  onNotify: (msg: string) => void;
}

function TrackSquareIcon({ type }: { type: TrackType }) {
  switch (type) {
    case 'kick808':
    case 'kick':
    case 'subKick':
    case 'drillKick':
    case 'acousticKick':
    case 'snare':
    case 'acousticSnare':
    case 'clap':
    case 'snap':
    case 'rimshot':
    case 'chat':
    case 'ohat':
    case 'crash':
    case 'ride':
    case 'perc':
    case 'tom808':
    case 'cowbell':
    case 'shaker':
    case 'conga':
    case 'bongo':
    case 'tambourine':
    case 'woodblock':
    case 'trianglePerc':
    case 'guiro':
    case 'drumKit':
    case 'tomHigh':
    case 'tomMid':
    case 'tomFloor':
    case 'timpani':
    case 'djembe':
    case 'tabla':
    case 'cajon':
    case 'splashCymbal':
    case 'chinaCymbal':
      return <Drum className="w-4 h-4" />;
    case 'pickedBass':
    case 'sub808':
    case 'glide808':
    case 'reeseBass':
    case 'acidBass':
    case 'synthBass':
    case 'slapBass':
    case 'uprightBass':
    case 'fmBass':
    case 'wobbleBass':
    case 'tubaBass':
    case 'cleanSub':
    case 'fretlessBass':
    case 'bass808Dist':
      return <Guitar className="w-4 h-4" />;
    case 'flute':
    case 'saxLead':
    case 'guitarPluck':
    case 'elecGuitar':
    case 'harp':
    case 'voxChop':
    case 'pizzicato':
    case 'trumpet':
    case 'trombone':
    case 'clarinet':
    case 'oboe':
    case 'panFlute':
    case 'harmonica':
    case 'sitar':
    case 'banjo':
    case 'ukulele':
    case 'steelDrum':
    case 'accordion':
      return <Music2 className="w-4 h-4" />;
    case 'lead':
    case 'bell':
    case 'pad':
    case 'epiano':
    case 'grandPiano':
    case 'uprightPiano':
    case 'classicKeyboard':
    case 'clavinet':
    case 'harpsichord':
    case 'pipeOrgan':
    case 'celesta':
    case 'vibraphone':
    case 'xylophone':
    case 'musicBox':
    case 'marimba':
    case 'kalimba':
    case 'organ':
    case 'choirPad':
    case 'supersaw':
    case 'pluckSynth':
    case 'customBeat':
      return <Piano className="w-4 h-4" />;
    case 'strings':
    case 'violin':
    case 'electricViolin':
    case 'viola':
    case 'cello':
    case 'frenchHorn':
    case 'fx':
    case 'brassHit':
    case 'vinylCrackle':
    case 'subDrop':
    case 'airSweep':
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 12v-2m4 6V8m4 10V6m4 8v-4m4 3v-2" />
        </svg>
      );
    case 'autoLevel':
      return <Sliders className="w-4 h-4" />;
    case 'autoFilter':
      return <Activity className="w-4 h-4" />;
  }
}


export const StudioView: React.FC<StudioViewProps> = ({
  title,
  genre,
  bpm,
  swing,
  stepCount,
  totalBars,
  scaleRoot,
  scaleType,
  master,
  tracks,
  onOpenMenu,
  onExitStudio,
  onSetBpm,
  onSetSwing,
  onSetStepCount,
  onChangeScale,
  onUpdateMaster,
  onAddTrack,
  onCreateCustomTrack,
  onUpdateTrack,
  onDuplicateTrack,
  onDeleteTrack,
  onClearAllTracks,
  onSaveToGallery,
  onImportProjectFile,
  onNotify,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [currentBar, setCurrentBar] = useState(0);
  const [loopSection, setLoopSection] = useState<{ startBar: number; endBar: number } | null>(null);
  const [showJumpBarPopover, setShowJumpBarPopover] = useState(false);
  const [jumpBarDraft, setJumpBarDraft] = useState('1');
  const [isScrubbingRuler, setIsScrubbingRuler] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerPanel>('none');
  const [showAddTrack, setShowAddTrack] = useState(false);
  const [showCoach, setShowCoach] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showCtrlPopover, setShowCtrlPopover] = useState(false);
  const [editingBpm, setEditingBpm] = useState(false);
  const [bpmDraft, setBpmDraft] = useState(String(bpm));
  const [previewActive, setPreviewActive] = useState(false);
  const [livePeakPct, setLivePeakPct] = useState(0);
  const [selectedClip, setSelectedClip] = useState<{
    trackId: string;
    startBar: number;
    lengthBars: number;
  } | null>(null);
  const [plainTrackPrompt, setPlainTrackPrompt] = useState<{ startBar: number } | null>(null);
  const [pianoRollTargetTrackId, setPianoRollTargetTrackId] = useState<string | null>(null);
  const [clipDrag, setClipDrag] = useState<{
    trackId: string;
    fromStartBar: number;
    lengthBars: number;
    previewStartBar: number;
    startX: number;
    barPx: number;
    hasMoved: boolean;
  } | null>(null);
  const [viewportSize, setViewportSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [bypassRotatePrompt, setBypassRotatePrompt] = useState(false);

  // Refs for real-time audio scheduler loop
  const stateRef = useRef({
    isPlaying,
    isRecording,
    bpm,
    swing,
    stepCount,
    totalBars,
    loopEnabled,
    loopSection,
    metronomeEnabled,
    master,
    tracks,
    currentStep,
    currentBar,
  });

  stateRef.current = {
    isPlaying,
    isRecording,
    bpm,
    swing,
    stepCount,
    totalBars,
    loopEnabled,
    loopSection,
    metronomeEnabled,
    master,
    tracks,
    currentStep,
    currentBar,
  };

  const nextStepTimeRef = useRef(0);
  const stepCursorRef = useRef(0);
  const barCursorRef = useRef(0);
  const schedulerTimerRef = useRef<number | null>(null);
  const uiTimersRef = useRef<Set<number>>(new Set());
  const analyserBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    setBpmDraft(String(bpm));
  }, [bpm]);

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      if (schedulerTimerRef.current !== null) {
        window.clearInterval(schedulerTimerRef.current);
      }
      uiTimersRef.current.forEach((t) => window.clearTimeout(t));
      uiTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!selectedClip) return;
    const trk = tracks.find((t) => t.id === selectedClip.trackId);
    if (!trk) {
      setSelectedClip(null);
      return;
    }
    const stillExists = trk.clips[selectedClip.startBar];
    if (!stillExists) {
      setSelectedClip(null);
    }
  }, [tracks, selectedClip]);

  // Sync master bus params whenever sliders move
  useEffect(() => {
    audioEngine.syncMasterParams(master, bpm);
  }, [master, bpm]);

  // Throttled live audio peak readout (~14fps, zero per-frame allocations)
  useEffect(() => {
    if (!isPlaying) {
      setLivePeakPct(0);
      return;
    }
    let raf = 0;
    let lastUiUpdate = 0;
    let lastPct = -1;
    const samplePeak = (ts: number) => {
      const analyser = audioEngine.getAnalyser();
      if (analyser && ts - lastUiUpdate >= 70) {
        lastUiUpdate = ts;
        if (!analyserBufRef.current || analyserBufRef.current.length !== analyser.frequencyBinCount) {
          analyserBufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
        const data = analyserBufRef.current;
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const dist = Math.abs(data[i] - 128) / 128;
          if (dist > peak) peak = dist;
        }
        const nextPct = Math.min(100, Math.round(peak * 145));
        if (nextPct !== lastPct) {
          lastPct = nextPct;
          setLivePeakPct(nextPct);
        }
      }
      raf = requestAnimationFrame(samplePeak);
    };
    raf = requestAnimationFrame(samplePeak);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const stopScheduler = () => {
    if (schedulerTimerRef.current !== null) {
      window.clearInterval(schedulerTimerRef.current);
      schedulerTimerRef.current = null;
    }
    uiTimersRef.current.forEach((t) => window.clearTimeout(t));
    uiTimersRef.current.clear();
  };

  const startPlayback = () => {
    const s = stateRef.current;
    const ctx = audioEngine.ensureContext(s.master, s.bpm);
    audioEngine.syncMasterParams(s.master, s.bpm);
    nextStepTimeRef.current = ctx.currentTime + 0.045;
    setIsPlaying(true);

    stopScheduler();
    schedulerTimerRef.current = window.setInterval(() => {
      const st = stateRef.current;
      const audioCtxTime = audioEngine.getCurrentTime();
      const stepDur = getStepDurationSec(st.bpm);

      // Recover cleanly if main thread stalled (prevents stacked multi-step glitch bursts)
      if (nextStepTimeRef.current < audioCtxTime - stepDur * 1.5) {
        nextStepTimeRef.current = audioCtxTime + 0.015;
      }

      while (nextStepTimeRef.current < audioCtxTime + 0.16) {
        const stepIdx = stepCursorRef.current;
        const barIdx = barCursorRef.current;
        const swingOffset = getStepSwingOffsetSec(stepIdx, st.bpm, st.swing);
        const hitTime = Math.max(audioCtxTime + 0.004, nextStepTimeRef.current + swingOffset);

        if (st.metronomeEnabled && stepIdx % 4 === 0) {
          audioEngine.triggerMetronome(stepIdx % 16 === 0, hitTime);
        }

        const anySolo = st.tracks.some((t) => t.solo);
        st.tracks.forEach((trk) => {
          if (trk.clipKind === 'auto') return;
          const audible = anySolo ? trk.solo : !trk.muted;
          if (!audible) return;
          const hasAnyClips = trk.clips.some(Boolean);
          if (hasAnyClips && !trk.clips[barIdx]) return;
          const cell = trk.steps[stepIdx % trk.steps.length];
          if (cell && cell.active) {
            audioEngine.triggerStepWithSubdivisions(trk, cell, hitTime, stepDur);
          }
        });

        audioEngine.applyAutomationAtStep(
          st.tracks,
          barIdx,
          stepIdx,
          st.stepCount,
          hitTime,
          st.master
        );

        const delayMs = Math.max(0, (hitTime - audioCtxTime) * 1000);
        const uiTimer = window.setTimeout(() => {
          uiTimersRef.current.delete(uiTimer);
          setCurrentStep(stepIdx);
          setCurrentBar(barIdx);
        }, delayMs);
        uiTimersRef.current.add(uiTimer);

        nextStepTimeRef.current += stepDur;
        stepCursorRef.current += 1;

        if (stepCursorRef.current >= st.stepCount) {
          stepCursorRef.current = 0;
          const nextBar = barCursorRef.current + 1;
          const sec = st.loopSection;
          const loopStart = sec ? sec.startBar : 0;
          const activeMaxBar = st.tracks.reduce((max, t) => {
            const lastIdx = t.clips.lastIndexOf(true);
            return Math.max(max, lastIdx + 1);
          }, 8);
          const loopLimit = sec
            ? Math.min(st.totalBars, sec.endBar + 1)
            : Math.max(4, Math.min(st.totalBars, activeMaxBar));

          if (nextBar >= loopLimit) {
            if (st.loopEnabled) {
              barCursorRef.current = loopStart;
            } else {
              stopScheduler();
              setIsPlaying(false);
              setPreviewActive(false);
              barCursorRef.current = loopStart;
              break;
            }
          } else {
            barCursorRef.current = Math.max(loopStart, nextBar);
          }
        }
      }
    }, 20);
  };

  const pausePlayback = () => {
    stopScheduler();
    setIsPlaying(false);
    setPreviewActive(false);
  };

  const seekToBar = (barIdx: number, stepIdx = 0) => {
    const safeBar = Math.max(0, Math.min(totalBars - 1, Math.round(barIdx)));
    const safeStep = Math.max(0, Math.min(stepCount - 1, Math.round(stepIdx)));
    barCursorRef.current = safeBar;
    stepCursorRef.current = safeStep;
    setCurrentBar(safeBar);
    setCurrentStep(safeStep);
    setJumpBarDraft(String(safeBar + 1));
  };

  const seekToStep = (stepIdx: number) => {
    const safeStep = Math.max(0, Math.min(stepCount - 1, Math.round(stepIdx)));
    stepCursorRef.current = safeStep;
    setCurrentStep(safeStep);
  };

  const handleRewind = () => {
    const targetBar = loopSection ? loopSection.startBar : 0;
    seekToBar(targetBar, 0);
    onNotify(`Playhead moved to Bar ${targetBar + 1}`);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      pausePlayback();
    } else {
      startPlayback();
    }
  };

  const handlePreviewToggle = () => {
    if (previewActive && isPlaying) {
      pausePlayback();
    } else {
      setPreviewActive(true);
      if (!isPlaying) startPlayback();
    }
  };

  const handleExportWav = async () => {
    try {
      onNotify('Rendering 16-bit WAV audio...');
      const blob = await audioEngine.renderWavBlob(tracks, bpm, swing, stepCount, master);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'emerald-beat'}-${bpm}bpm.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify('WAV exported to your downloads.');
    } catch {
      onNotify('Could not export WAV audio.');
    }
  };

  const handleExportJson = () => {
    const payload = {
      app: 'EMERALD_BEAT_LAB',
      title,
      genre,
      bpm,
      swing,
      stepCount,
      totalBars,
      scaleRoot,
      scaleType,
      master,
      tracks,
      updatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'emerald-beat'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    onNotify('Project exported as JSON.');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        if (stateRef.current.isPlaying) pausePlayback();
        else startPlayback();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopScheduler();
    };
  }, []);

  const isPortraitPhone = viewportSize.w < 700 && viewportSize.h > viewportSize.w && !bypassRotatePrompt;

  const barMarks = useMemo(() => Array.from({ length: totalBars }, (_, i) => i), [totalBars]);

  const playheadPct = useMemo(() => {
    const progress = (currentBar + currentStep / Math.max(1, stepCount)) / totalBars;
    return Math.min(100, Math.max(0, progress * 100));
  }, [currentBar, currentStep, stepCount, totalBars]);

  const toggleDrawer = (panel: StudioDrawerPanel) => {
    setActiveDrawer((prev) => (prev === panel ? 'none' : panel));
  };

  const handleAddCustomAtBar = (startBar = 0, type: TrackType = 'customBeat') => {
    const newId = onCreateCustomTrack(type, startBar);
    setSelectedClip(null);
    setPlainTrackPrompt(null);
    setPianoRollTargetTrackId(newId);
    setActiveDrawer('pianoroll');
  };

  if (isPortraitPhone) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-between bg-[#F4FDF8] dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-6 py-8">
        <div className="w-full flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="h-11 w-11 flex items-center justify-center rounded-xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
          <span className="text-sm font-extrabold tracking-tight text-emerald-950 dark:text-emerald-300">
            EMERALD BEAT LAB
          </span>
          <button
            type="button"
            onClick={onExitStudio}
            aria-label="Exit Studio"
            className="h-11 w-11 flex items-center justify-center rounded-xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-w-xs text-center space-y-5">
          <div className="mx-auto w-24 h-24 rounded-3xl bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <RotateCw className="w-11 h-11" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Rotate Your Phone Sideways
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              The Studio timeline and multi-track sequencer are designed for landscape mode so every track, bar ruler, and transport control fits cleanly.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => setBypassRotatePrompt(true)}
              className="w-full py-3 px-4 rounded-xl bg-[#00E676] text-slate-950 font-bold text-sm hover:brightness-105 transition cursor-pointer"
            >
              Open Studio Landscape View
            </button>
            <button
              type="button"
              onClick={onExitStudio}
              className="w-full py-2.5 px-4 rounded-xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Turn phone horizontally for full studio ergonomics
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-screen w-full flex flex-col bg-[#F5FDF8] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden"
      data-testid="studio-workspace"
    >
      {/* ==================== TOP STUDIO HEADER BAR ==================== */}
      <header className="shrink-0 h-11 lg:h-14 border-b border-emerald-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-2 sm:px-3 lg:px-4 flex items-center justify-between gap-1.5 lg:gap-3">
        {/* Left: 3-dots menu + Brand + Action Buttons */}
        <div className="flex items-center gap-1.5 lg:gap-2.5 min-w-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="h-8 w-8 lg:h-9 lg:w-9 shrink-0 flex items-center justify-center rounded-xl border border-emerald-200/80 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0 pr-1.5 lg:pr-2 border-r border-emerald-200/80 dark:border-slate-800">
            <img
              src={emeraldLogo}
              alt="Emerald Beat Lab logo"
              className="h-7 w-7 lg:h-8 lg:w-8 rounded-[4px] object-cover shrink-0 shadow-xs border border-emerald-500/30"
            />
            <div className="leading-none">
              <div className="text-[11px] lg:text-xs font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                EMERALD
              </div>
              <div className="hidden lg:block text-[11px] font-bold tracking-tight text-slate-700 dark:text-slate-300 whitespace-nowrap">
                BEAT LAB
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddTrack(true)}
            className="h-8 lg:h-9 px-2 lg:px-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] lg:text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Add Track</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('layers')}
            className={`h-8 lg:h-9 px-2 lg:px-3 rounded-xl border text-[11px] lg:text-xs font-semibold flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeDrawer === 'layers'
                ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                : 'border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span>Layers ({tracks.length > 0 ? tracks.length : 'Unlimited'})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCoach(true)}
            className="h-8 lg:h-9 px-2 lg:px-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] lg:text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span>
              <span className="hidden lg:inline">Studio </span>Coach
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="h-8 lg:h-9 px-2 lg:px-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] lg:text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span>
              Save<span className="hidden lg:inline">/Export</span>
            </span>
          </button>
        </div>

        {/* Right: Clean project name + Clear action + Fullscreen button */}
        <div className="flex items-center gap-1 lg:gap-2 shrink-0">
          <span className="hidden xl:inline text-xs font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
            {title}
          </span>
          {tracks.length > 0 && (
            <button
              type="button"
              onClick={() => {
                pausePlayback();
                onClearAllTracks();
                setSelectedClip(null);
              }}
              aria-label="Clear Studio timeline"
              className="h-8 lg:h-9 px-2 lg:px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] lg:text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-300 transition cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          )}
          <FullscreenButton onNotify={onNotify} compact />
        </div>
      </header>

      {/* ==================== MAIN ARRANGER TIMELINE ==================== */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-[76px] overflow-auto relative bg-[#F8FEFA] dark:bg-slate-950">
          <div className="min-w-[1040px] min-h-full flex flex-col">
            {/* Bar Number Ruler — Tap or Drag to Scrub Playhead & Set Play Section */}
            <div className="sticky top-0 z-20 flex border-b border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="w-44 sm:w-52 lg:w-60 shrink-0 border-r border-emerald-200 dark:border-slate-800 px-2 sm:px-3 py-1 flex items-center justify-between gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 relative">
                <span>TRACKS</span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => seekToBar(currentBar - 1, 0)}
                    aria-label="Previous bar"
                    className="h-5 w-5 rounded flex items-center justify-center text-slate-500 hover:bg-emerald-100 hover:text-emerald-800 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setJumpBarDraft(String(currentBar + 1));
                      setShowJumpBarPopover((v) => !v);
                    }}
                    title="Jump to bar number or set play section"
                    aria-label="Jump to bar or set play section"
                    className="font-mono-num text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded px-1.5 py-0.5 hover:bg-emerald-100 cursor-pointer"
                  >
                    BAR {String(currentBar + 1).padStart(2, '0')}
                  </button>
                  <button
                    type="button"
                    onClick={() => seekToBar(currentBar + 1, 0)}
                    aria-label="Next bar"
                    className="h-5 w-5 rounded flex items-center justify-center text-slate-500 hover:bg-emerald-100 hover:text-emerald-800 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {showJumpBarPopover && (
                  <div
                    className="absolute top-9 right-1 z-50 w-56 rounded-xl border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xl space-y-2.5 text-xs font-normal"
                    data-testid="jump-bar-popover"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Playhead &amp; Section
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowJumpBarPopover(false)}
                        aria-label="Close jump bar popover"
                        className="text-slate-400 hover:text-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const num = Math.max(1, Math.min(totalBars, Number(jumpBarDraft) || 1));
                        seekToBar(num - 1, 0);
                        onNotify(`Playhead jumped to Bar ${num}`);
                        setShowJumpBarPopover(false);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                        Go Bar
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={totalBars}
                        value={jumpBarDraft}
                        onChange={(e) => setJumpBarDraft(e.target.value)}
                        aria-label="Jump to bar number"
                        className="w-16 rounded-lg border border-emerald-300 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-2 py-1 text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="flex-1 rounded-lg bg-[#00E676] py-1 px-2 text-xs font-bold text-slate-950 cursor-pointer hover:brightness-105"
                      >
                        Jump
                      </button>
                    </form>
                    <div className="border-t border-emerald-100 dark:border-slate-800 pt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>Loop Section</span>
                        {loopSection ? (
                          <button
                            type="button"
                            onClick={() => {
                              setLoopSection(null);
                              onNotify('Play section cleared (Full arrangement)');
                            }}
                            className="text-rose-600 font-bold cursor-pointer"
                          >
                            Reset
                          </button>
                        ) : (
                          <span className="text-slate-400">Off</span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="flex flex-col text-[10px] text-slate-500">
                          Start Bar
                          <input
                            type="number"
                            min={1}
                            max={totalBars}
                            value={(loopSection?.startBar ?? 0) + 1}
                            onChange={(e) => {
                              const s = (Number(e.target.value) || 1) - 1;
                              const end = loopSection?.endBar ?? Math.min(totalBars - 1, s + 7);
                              setLoopSection(clampPlaySectionRange(s, end, totalBars));
                            }}
                            className="mt-0.5 rounded border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-1 text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                          />
                        </label>
                        <label className="flex flex-col text-[10px] text-slate-500">
                          End Bar
                          <input
                            type="number"
                            min={1}
                            max={totalBars}
                            value={(loopSection?.endBar ?? Math.min(7, totalBars - 1)) + 1}
                            onChange={(e) => {
                              const end = (Number(e.target.value) || 1) - 1;
                              const s = loopSection?.startBar ?? 0;
                              setLoopSection(clampPlaySectionRange(s, end, totalBars));
                            }}
                            className="mt-0.5 rounded border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 py-1 text-xs font-mono-num font-bold text-slate-900 dark:text-white"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div
                className="flex-1 grid relative select-none touch-none cursor-ew-resize"
                style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(22px, 1fr))` }}
                data-testid="timeline-ruler"
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const targetBar = Math.floor(ratio * totalBars);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsScrubbingRuler(true);
                  seekToBar(targetBar, 0);
                }}
                onPointerMove={(e) => {
                  if (!isScrubbingRuler) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const targetBar = Math.floor(ratio * totalBars);
                  if (targetBar !== currentBar) {
                    seekToBar(targetBar, 0);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  setIsScrubbingRuler(false);
                }}
                onPointerCancel={() => setIsScrubbingRuler(false)}
              >
                {barMarks.map((b) => {
                  const isMajor = b % 4 === 0;
                  const isCurrent = b === currentBar;
                  const inLoopSection =
                    loopSection !== null && b >= loopSection.startBar && b <= loopSection.endBar;
                  return (
                    <div
                      key={b}
                      title={`Jump to Bar ${b + 1}`}
                      className={`h-8 border-r flex flex-col justify-between px-0.5 py-0.5 text-[10px] font-mono-num transition ${
                        isCurrent
                          ? 'bg-[#00E676] text-slate-950 font-extrabold border-emerald-600'
                          : inLoopSection
                            ? 'bg-emerald-100/90 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold'
                            : isMajor
                              ? 'border-emerald-300 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-200 bg-[#F4FDF8] dark:bg-slate-900'
                              : 'border-emerald-100 dark:border-slate-800/70 text-slate-400/70'
                      }`}
                    >
                      <span className="leading-none">{isMajor || isCurrent ? b + 1 : '·'}</span>
                      {inLoopSection && (
                        <span className="h-1 w-full rounded-full bg-[#00C853]/80" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tracks Area or Clear Empty Timeline */}
            <div className="flex-1 flex flex-col relative">
              {/* Vertical Playhead Line */}
              <div className="pointer-events-none absolute top-0 bottom-0 left-44 sm:left-52 lg:left-60 right-0 z-10">
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#00C853]"
                  style={{ left: `${playheadPct}%` }}
                >
                  <div className="-ml-1.5 -mt-1.5 w-3.5 h-3 bg-[#00C853] rounded-b-sm" />
                </div>
              </div>

              {tracks.length === 0 ? (
                <div className="flex-1 flex min-h-[200px]">
                  {/* Left empty track column */}
                  <div className="w-44 sm:w-52 lg:w-60 shrink-0 border-r border-emerald-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-3 sm:p-4 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Studio Timeline Clear
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-500 mt-1">
                      Tap a clear track bar or Add First Beat Layer to produce.
                    </p>
                  </div>

                  {/* Right grid backdrop — clickable to reveal + Add Custom Beat */}
                  <div className="flex-1 relative">
                    <div
                      className="absolute inset-0 grid opacity-80"
                      style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(20px, 1fr))` }}
                    >
                      {barMarks.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setPlainTrackPrompt({ startBar: Math.floor(b / 4) * 4 })}
                          aria-label={`Select clear timeline bar ${b + 1}`}
                          className={`h-full border-r cursor-pointer hover:bg-emerald-500/10 transition ${
                            b % 4 === 3
                              ? 'border-emerald-200 dark:border-slate-800'
                              : 'border-emerald-100/70 dark:border-slate-900'
                          } ${
                            plainTrackPrompt &&
                            b >= plainTrackPrompt.startBar &&
                            b < plainTrackPrompt.startBar + 4
                              ? 'bg-emerald-400/15'
                              : ''
                          }`}
                        />
                      ))}
                    </div>

                    <div className="pointer-events-none sticky left-44 sm:left-52 lg:left-60 w-[calc(100vw-11.5rem)] sm:w-[calc(100vw-13.5rem)] lg:w-[calc(100vw-15.5rem)] max-w-[900px] h-full flex items-center justify-center p-4">
                      <div className="pointer-events-auto relative z-10 rounded-2xl border border-emerald-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-5 py-4 sm:px-6 sm:py-5 shadow-sm text-center max-w-md w-full space-y-2.5">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Ready to Build Your Beat
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {plainTrackPrompt
                            ? `Selected plain bars ${plainTrackPrompt.startBar + 1}–${plainTrackPrompt.startBar + 4}. Tap Add to build your custom beat sound in Piano Roll.`
                            : `Open Add Track for ${SOUND_CATALOG.length} sounds, or tap Custom Make to design your own sound straight in Piano Roll.`}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleAddCustomAtBar(plainTrackPrompt?.startBar ?? 0, 'customBeat')}
                            data-testid="clear-timeline-custom-btn"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-4 py-2 text-xs font-bold text-slate-950 hover:brightness-105 transition cursor-pointer"
                          >
                            <Piano className="w-4 h-4" />
                            <span>
                              {plainTrackPrompt
                                ? `Add Custom Beat (Bars ${plainTrackPrompt.startBar + 1}–${plainTrackPrompt.startBar + 4})`
                                : 'Add Custom Beat (Piano Roll)'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddTrack(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-emerald-50 dark:hover:bg-slate-700 transition cursor-pointer"
                          >
                            <Plus className="w-4 h-4 text-emerald-600" />
                            <span>Add First Beat Layer</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-emerald-200/70 dark:divide-slate-800">
                  {tracks.map((trk, idx) => {
                    const spans = groupClipsIntoSpans(trk.clips, trk.clipSplits);
                    return (
                      <div
                        key={trk.id}
                        className="flex items-stretch min-h-[62px] bg-white/80 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900 transition"
                      >
                        {/* Left Track Header */}
                        <div className="w-44 sm:w-52 lg:w-60 shrink-0 border-r border-emerald-200 dark:border-slate-800 px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1.5 bg-white dark:bg-slate-900">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.previewSoundType(trk.type, master, bpm);
                              }}
                              title={`Audition ${trk.name}`}
                              aria-label={`Audition ${trk.name}`}
                              className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0 text-white shadow-xs hover:brightness-105 transition cursor-pointer"
                              style={{ backgroundColor: trk.color }}
                            >
                              <TrackSquareIcon type={trk.type} />
                            </button>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {idx + 1}. {trk.name}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {trk.category}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onUpdateTrack(trk.id, { muted: !trk.muted })}
                              aria-label={`Mute ${trk.name}`}
                              className={`h-6 w-6 rounded text-[10px] font-bold cursor-pointer ${
                                trk.muted
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              M
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateTrack(trk.id, { solo: !trk.solo })}
                              aria-label={`Solo ${trk.name}`}
                              className={`h-6 w-6 rounded text-[10px] font-bold cursor-pointer ${
                                trk.solo
                                  ? 'bg-[#00E676] text-slate-950'
                                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              S
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTrack(trk.id)}
                              aria-label={`Remove ${trk.name}`}
                              className="h-6 w-6 rounded flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Right Timeline Grid */}
                        <div className="flex-1 relative py-1">
                          {/* Background grid lines + click-to-toggle 4-bar blocks */}
                          <div
                            className="absolute inset-0 grid"
                            style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(20px, 1fr))` }}
                          >
                            {barMarks.map((b) => (
                              <button
                                key={b}
                                type="button"
                                onClick={() => {
                                  const blockStart = Math.floor(b / 4) * 4;
                                  onUpdateTrack(trk.id, {
                                    clips: toggleClipRange(trk.clips, blockStart, 4),
                                  });
                                }}
                                aria-label={`Toggle ${trk.name} bar ${b + 1}`}
                                className={`h-full border-r cursor-pointer hover:bg-emerald-500/10 transition ${
                                  b % 4 === 3
                                    ? 'border-emerald-200/90 dark:border-slate-700'
                                    : 'border-emerald-100/60 dark:border-slate-800/60'
                                }`}
                              />
                            ))}
                          </div>

                          {/* Visual Clips Layer */}
                          {trk.clipKind === 'auto' ? (
                            <div className="relative h-full w-full pointer-events-none px-1 flex items-center">
                              <div className="w-full h-12 relative">
                                <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 absolute top-0 left-1">
                                  {trk.clipLabel}
                                </span>
                                <svg className="w-full h-full" viewBox="0 0 800 50" preserveAspectRatio="none">
                                  {trk.type === 'autoLevel' ? (
                                    <polyline
                                      fill="none"
                                      stroke="#14B8A6"
                                      strokeWidth="2.2"
                                      points="0,38 50,38 90,14 140,38 190,14 240,38 290,14 340,38 410,22 480,38 540,14 590,38 640,14 690,38 740,14 800,14"
                                    />
                                  ) : (
                                    <path
                                      d="M0,40 C120,38 200,14 310,14 C420,14 480,40 590,40 C680,40 740,16 800,16"
                                      fill="none"
                                      stroke="#0D9488"
                                      strokeWidth="2.2"
                                    />
                                  )}
                                </svg>
                              </div>
                            </div>
                          ) : (
                            <div
                              className="relative h-full grid pointer-events-none"
                              style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(20px, 1fr))` }}
                            >
                              {spans.map((span) => {
                                const isDraggingThis =
                                  clipDrag?.trackId === trk.id &&
                                  clipDrag.fromStartBar === span.startBar &&
                                  clipDrag.hasMoved;
                                const displayStart = isDraggingThis
                                  ? clipDrag.previewStartBar
                                  : span.startBar;
                                const isSelected =
                                  selectedClip?.trackId === trk.id &&
                                  selectedClip.startBar === span.startBar;

                                return (
                                  <div
                                    key={`${span.startBar}-${span.lengthBars}`}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`${trk.name} clip bars ${span.startBar + 1} to ${span.startBar + span.lengthBars}`}
                                    onPointerDown={(e) => {
                                      e.stopPropagation();
                                      const gridEl = e.currentTarget.parentElement;
                                      const barPx = gridEl
                                        ? gridEl.getBoundingClientRect().width / totalBars
                                        : 22;
                                      e.currentTarget.setPointerCapture(e.pointerId);
                                      setClipDrag({
                                        trackId: trk.id,
                                        fromStartBar: span.startBar,
                                        lengthBars: span.lengthBars,
                                        previewStartBar: span.startBar,
                                        startX: e.clientX,
                                        barPx,
                                        hasMoved: false,
                                      });
                                    }}
                                    onPointerMove={(e) => {
                                      if (
                                        !clipDrag ||
                                        clipDrag.trackId !== trk.id ||
                                        clipDrag.fromStartBar !== span.startBar
                                      ) {
                                        return;
                                      }
                                      const dx = e.clientX - clipDrag.startX;
                                      const movedEnough = clipDrag.hasMoved || Math.abs(dx) >= 6;
                                      if (!movedEnough) return;
                                      const deltaBars = Math.round(dx / Math.max(12, clipDrag.barPx));
                                      const nextBar = Math.max(
                                        0,
                                        Math.min(
                                          totalBars - clipDrag.lengthBars,
                                          clipDrag.fromStartBar + deltaBars
                                        )
                                      );
                                      if (nextBar !== clipDrag.previewStartBar || !clipDrag.hasMoved) {
                                        setClipDrag({
                                          ...clipDrag,
                                          previewStartBar: nextBar,
                                          hasMoved: true,
                                        });
                                      }
                                    }}
                                    onPointerUp={(e) => {
                                      if (
                                        !clipDrag ||
                                        clipDrag.trackId !== trk.id ||
                                        clipDrag.fromStartBar !== span.startBar
                                      ) {
                                        return;
                                      }
                                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                        e.currentTarget.releasePointerCapture(e.pointerId);
                                      }
                                      if (clipDrag.hasMoved) {
                                        if (clipDrag.previewStartBar !== clipDrag.fromStartBar) {
                                          onUpdateTrack(trk.id, {
                                            clips: moveClipSpan(
                                              trk.clips,
                                              clipDrag.fromStartBar,
                                              clipDrag.lengthBars,
                                              clipDrag.previewStartBar
                                            ),
                                          });
                                          setSelectedClip({
                                            trackId: trk.id,
                                            startBar: clipDrag.previewStartBar,
                                            lengthBars: clipDrag.lengthBars,
                                          });
                                        }
                                      } else {
                                        setSelectedClip((prev) =>
                                          prev &&
                                          prev.trackId === trk.id &&
                                          prev.startBar === span.startBar
                                            ? null
                                            : {
                                                trackId: trk.id,
                                                startBar: span.startBar,
                                                lengthBars: span.lengthBars,
                                              }
                                        );
                                      }
                                      setClipDrag(null);
                                    }}
                                    onPointerCancel={() => setClipDrag(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'ArrowLeft') {
                                        e.preventDefault();
                                        const nextBar = Math.max(0, span.startBar - 1);
                                        onUpdateTrack(trk.id, {
                                          clips: moveClipSpan(trk.clips, span.startBar, span.lengthBars, nextBar),
                                        });
                                        setSelectedClip({ trackId: trk.id, startBar: nextBar, lengthBars: span.lengthBars });
                                      } else if (e.key === 'ArrowRight') {
                                        e.preventDefault();
                                        const nextBar = Math.min(totalBars - span.lengthBars, span.startBar + 1);
                                        onUpdateTrack(trk.id, {
                                          clips: moveClipSpan(trk.clips, span.startBar, span.lengthBars, nextBar),
                                        });
                                        setSelectedClip({ trackId: trk.id, startBar: nextBar, lengthBars: span.lengthBars });
                                      }
                                    }}
                                    style={{
                                      gridColumn: `${displayStart + 1} / span ${span.lengthBars}`,
                                      backgroundColor: trk.muted ? '#CBD5E1' : trk.clipBg,
                                      borderColor: trk.muted ? '#94A3B8' : trk.clipBorder,
                                      color: trk.muted ? '#475569' : trk.clipText,
                                    }}
                                    className={`pointer-events-auto touch-none select-none cursor-grab active:cursor-grabbing mx-0.5 rounded-lg border px-2 py-1 flex flex-col justify-between overflow-hidden shadow-xs transition-shadow ${
                                      isDraggingThis
                                        ? 'ring-2 ring-slate-950 dark:ring-white opacity-95 shadow-md z-10'
                                        : isSelected
                                          ? 'ring-2 ring-[#00C853] shadow-sm'
                                          : 'hover:brightness-95'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-[10px] font-bold truncate leading-tight">
                                        {trk.clipLabel}
                                      </span>
                                      <GripHorizontal className="w-3 h-3 shrink-0 opacity-60" />
                                    </div>

                                    {trk.clipKind === 'audio' ? (
                                      <svg className="w-full h-5 opacity-80 pointer-events-none" viewBox="0 0 120 20" preserveAspectRatio="none">
                                        <path
                                          d="M0 10 L4 4 L8 15 L12 2 L16 17 L20 6 L24 14 L28 3 L32 16 L36 7 L40 13 L44 4 L48 16 L52 6 L56 14 L60 5 L64 15 L68 3 L72 17 L76 6 L80 14 L84 4 L88 15 L92 6 L96 14 L100 5 L104 16 L108 6 L112 13 L116 7 L120 10"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="1.4"
                                        />
                                      </svg>
                                    ) : trk.clipKind === 'drum' ? (
                                      <svg className="w-full h-4 opacity-80 pointer-events-none" viewBox="0 0 100 16" preserveAspectRatio="none">
                                        {[6, 16, 26, 36, 46, 56, 66, 76, 86, 94].map((x, i) => (
                                          <circle
                                            key={x}
                                            cx={x}
                                            cy={i % 2 === 0 ? 11 : 6}
                                            r={i % 3 === 0 ? 2 : 1.3}
                                            fill="currentColor"
                                          />
                                        ))}
                                      </svg>
                                    ) : (
                                      <svg className="w-full h-4 opacity-80 pointer-events-none" viewBox="0 0 100 16" preserveAspectRatio="none">
                                        <rect x="4" y="3" width="12" height="2.5" rx="1" fill="currentColor" />
                                        <rect x="20" y="9" width="10" height="2.5" rx="1" fill="currentColor" />
                                        <rect x="35" y="5" width="14" height="2.5" rx="1" fill="currentColor" />
                                        <rect x="54" y="11" width="11" height="2.5" rx="1" fill="currentColor" />
                                        <rect x="70" y="4" width="13" height="2.5" rx="1" fill="currentColor" />
                                        <rect x="86" y="8" width="10" height="2.5" rx="1" fill="currentColor" />
                                      </svg>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Quick Piano Roll Add when a track has no clips yet (clear track) */}
                          {trk.clipKind !== 'auto' && spans.length === 0 && (
                            <div className="pointer-events-none sticky left-44 sm:left-52 lg:left-60 w-[calc(100vw-12rem)] sm:w-[calc(100vw-14rem)] lg:w-[calc(100vw-16rem)] max-w-[540px] h-full flex items-center justify-center px-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateTrack(trk.id, {
                                    clips: toggleClipRange(trk.clips, 0, 4),
                                  });
                                  setPianoRollTargetTrackId(trk.id);
                                  setActiveDrawer('pianoroll');
                                }}
                                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 shadow-xs hover:bg-emerald-50 dark:hover:bg-emerald-950 transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add in Piano Roll</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Plain / Clear Track Row Below Existing Tracks */}
                  <div
                    className="flex-1 min-h-[86px] flex items-stretch bg-[#F7FDF9]/85 dark:bg-slate-900/35 border-t border-dashed border-emerald-200/90 dark:border-slate-800"
                    data-testid="plain-track-row"
                  >
                    <div className="w-44 sm:w-52 lg:w-60 shrink-0 border-r border-emerald-200 dark:border-slate-800 px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2 bg-white/60 dark:bg-slate-900/50">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClip(null);
                          setPlainTrackPrompt((prev) => prev || { startBar: 0 });
                        }}
                        className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                      >
                        <div className="h-8 w-8 rounded-lg border border-dashed border-emerald-400 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                          <Plus className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                            Plain Track
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {plainTrackPrompt ? 'Ready to Add Beat' : 'Tap track for Add'}
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="flex-1 relative min-h-[86px]">
                      <div
                        className="absolute inset-0 grid"
                        style={{ gridTemplateColumns: `repeat(${totalBars}, minmax(20px, 1fr))` }}
                      >
                        {barMarks.map((b) => {
                          const isHighlighted =
                            plainTrackPrompt !== null &&
                            b >= plainTrackPrompt.startBar &&
                            b < plainTrackPrompt.startBar + 4;
                          return (
                            <button
                              key={b}
                              type="button"
                              onClick={() => {
                                setSelectedClip(null);
                                setPlainTrackPrompt({ startBar: Math.floor(b / 4) * 4 });
                              }}
                              aria-label={`Tap plain track bar ${b + 1}`}
                              className={`h-full border-r cursor-pointer transition ${
                                isHighlighted
                                  ? 'bg-emerald-400/20 border-emerald-300 dark:border-emerald-700'
                                  : b % 4 === 3
                                    ? 'border-emerald-200/70 dark:border-slate-800 hover:bg-emerald-500/10'
                                    : 'border-emerald-100/50 dark:border-slate-800/40 hover:bg-emerald-500/10'
                              }`}
                            />
                          );
                        })}
                      </div>

                      {/* Sticky Viewport-Centered Prompt or Add Button */}
                      <div className="pointer-events-none sticky left-44 sm:left-52 lg:left-60 w-[calc(100vw-11.5rem)] sm:w-[calc(100vw-13.5rem)] lg:w-[calc(100vw-15.5rem)] max-w-[780px] h-full flex items-center justify-center px-3 py-2">
                        {plainTrackPrompt ? (
                          <div className="pointer-events-auto relative z-10 flex flex-wrap items-center gap-2 rounded-xl border border-[#00C853] bg-white/95 dark:bg-slate-900/95 px-3 py-1.5 shadow-md">
                            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                              Custom Beat · Bars {plainTrackPrompt.startBar + 1}–{plainTrackPrompt.startBar + 4}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddCustomAtBar(plainTrackPrompt.startBar, 'customBeat')}
                              data-testid="plain-track-add-btn"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E676] px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:brightness-105 transition cursor-pointer shadow-xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add · Open Piano Roll</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPlainTrackPrompt(null)}
                              aria-label="Dismiss plain track prompt"
                              className="h-6 w-6 rounded-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-white/70 dark:bg-slate-900/60 px-3 py-1 rounded-lg border border-emerald-100 dark:border-slate-800/80">
                            Tap plain track space to reveal Add &amp; make a custom sound in Piano Roll
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Selected Clip Quick Move / Split / Edit Bar (shown when no sub-panel drawer is open) */}
        {selectedClip && activeDrawer === 'none' && (() => {
          const selTrack = tracks.find((t) => t.id === selectedClip.trackId);
          if (!selTrack) return null;
          const canSplit = selectedClip.lengthBars >= 2;
          const canDuplicate = selectedClip.startBar + selectedClip.lengthBars * 2 <= totalBars;
          return (
            <div
              className="shrink-0 border-t border-emerald-200 dark:border-slate-800 bg-[#E8FFF3] dark:bg-emerald-950/70 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              data-testid="selected-clip-bar"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-950 dark:text-emerald-200">
                  {selTrack.name} · Bars {selectedClip.startBar + 1}–{selectedClip.startBar + selectedClip.lengthBars}
                </span>
                <span className="hidden md:inline text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                  Drag clip or use Split, Loop Here &amp; Piano Roll
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedClip.startBar <= 0}
                  onClick={() => {
                    const nextBar = Math.max(0, selectedClip.startBar - 1);
                    onUpdateTrack(selTrack.id, {
                      clips: moveClipSpan(
                        selTrack.clips,
                        selectedClip.startBar,
                        selectedClip.lengthBars,
                        nextBar
                      ),
                    });
                    setSelectedClip({ ...selectedClip, startBar: nextBar });
                  }}
                  aria-label="Move beat clip left"
                  className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Left</span>
                </button>
                <button
                  type="button"
                  disabled={selectedClip.startBar + selectedClip.lengthBars >= totalBars}
                  onClick={() => {
                    const nextBar = Math.min(
                      totalBars - selectedClip.lengthBars,
                      selectedClip.startBar + 1
                    );
                    onUpdateTrack(selTrack.id, {
                      clips: moveClipSpan(
                        selTrack.clips,
                        selectedClip.startBar,
                        selectedClip.lengthBars,
                        nextBar
                      ),
                    });
                    setSelectedClip({ ...selectedClip, startBar: nextBar });
                  }}
                  aria-label="Move beat clip right"
                  className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <span className="hidden sm:inline">Right</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canSplit}
                  onClick={() => {
                    const playheadInside =
                      currentBar > selectedClip.startBar &&
                      currentBar < selectedClip.startBar + selectedClip.lengthBars
                        ? currentBar
                        : undefined;
                    const res = splitClipSpanAt(
                      selTrack.clips,
                      selTrack.clipSplits,
                      selectedClip.startBar,
                      selectedClip.lengthBars,
                      playheadInside
                    );
                    if (!res) return;
                    onUpdateTrack(selTrack.id, { clipSplits: res.clipSplits });
                    setSelectedClip({
                      trackId: selTrack.id,
                      startBar: res.left.startBar,
                      lengthBars: res.left.lengthBars,
                    });
                    onNotify(
                      `Split into Bars ${res.left.startBar + 1}–${res.left.startBar + res.left.lengthBars} & ${res.right.startBar + 1}–${res.right.startBar + res.right.lengthBars}`
                    );
                  }}
                  aria-label="Split beat clip"
                  className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  disabled={!canDuplicate}
                  onClick={() => {
                    const res = duplicateClipSpanRight(
                      selTrack.clips,
                      selTrack.clipSplits,
                      selectedClip.startBar,
                      selectedClip.lengthBars
                    );
                    if (!res) return;
                    onUpdateTrack(selTrack.id, {
                      clips: res.clips,
                      clipSplits: res.clipSplits,
                    });
                    setSelectedClip({
                      trackId: selTrack.id,
                      startBar: res.newStartBar,
                      lengthBars: selectedClip.lengthBars,
                    });
                    onNotify(`Duplicated clip to Bars ${res.newStartBar + 1}–${res.newStartBar + selectedClip.lengthBars}`);
                  }}
                  aria-label="Duplicate beat clip"
                  className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden sm:inline">Dup</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoopSection({
                      startBar: selectedClip.startBar,
                      endBar: selectedClip.startBar + selectedClip.lengthBars - 1,
                    });
                    seekToBar(selectedClip.startBar, 0);
                    onNotify(
                      `Loop section set to Bars ${selectedClip.startBar + 1}–${selectedClip.startBar + selectedClip.lengthBars}`
                    );
                  }}
                  aria-label="Loop this section"
                  className="h-7 px-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Loop</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPianoRollTargetTrackId(selTrack.id);
                    setActiveDrawer('pianoroll');
                  }}
                  className="h-7 px-2.5 rounded-lg bg-[#00E676] text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Piano className="w-3.5 h-3.5" />
                  <span>Piano Roll</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateTrack(selTrack.id, {
                      clips: toggleClipRange(
                        selTrack.clips,
                        selectedClip.startBar,
                        selectedClip.lengthBars
                      ),
                    });
                    setSelectedClip(null);
                  }}
                  aria-label="Remove beat clip"
                  className="h-7 px-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClip(null)}
                  aria-label="Close clip mover"
                  className="h-7 w-7 rounded-lg border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* Docked Sub-Panel (Mixer / FX / Piano Roll / Step Sequencer / Layers) */}
        {activeDrawer === 'mixer' && (
          <MixerPanel
            tracks={tracks}
            onUpdateTrack={onUpdateTrack}
            onClose={() => setActiveDrawer('none')}
          />
        )}
        {activeDrawer === 'fx' && (
          <FxPanel
            tracks={tracks}
            master={master}
            isPlaying={isPlaying}
            onUpdateMaster={onUpdateMaster}
            onUpdateTrack={onUpdateTrack}
            onClose={() => setActiveDrawer('none')}
          />
        )}
        {activeDrawer === 'sequencer' && (
          <SequencerPanel
            tracks={tracks}
            stepCount={stepCount}
            currentStep={currentStep}
            onUpdateTrack={onUpdateTrack}
            onClose={() => setActiveDrawer('none')}
          />
        )}
        {activeDrawer === 'layers' && (
          <LayersPanel
            tracks={tracks}
            onDuplicateTrack={onDuplicateTrack}
            onDeleteTrack={onDeleteTrack}
            onOpenAddTrack={() => setShowAddTrack(true)}
            onClose={() => setActiveDrawer('none')}
          />
        )}
      </div>

      {/* ==================== BOTTOM TRANSPORT & STUDIO DOCK ==================== */}
      <footer className="shrink-0 relative border-t border-emerald-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-2 sm:px-3 lg:px-4 py-1.5 lg:py-2 flex items-center justify-between gap-1.5 lg:gap-2">
        {/* Left Dock: Mixer, FX, Piano Roll, + */}
        <div className="flex items-center gap-1 lg:gap-2 min-w-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => toggleDrawer('mixer')}
            className={`h-8 lg:h-9 px-2 lg:px-3 rounded-xl border text-[11px] lg:text-xs font-semibold flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeDrawer === 'mixer'
                ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                : 'border-emerald-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Mixer</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('fx')}
            className={`h-8 lg:h-9 px-2 lg:px-3 rounded-xl border text-[11px] lg:text-xs font-semibold flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeDrawer === 'fx'
                ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                : 'border-emerald-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>FX</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('pianoroll')}
            className={`h-8 lg:h-9 px-2 lg:px-3 rounded-xl border text-[11px] lg:text-xs font-semibold flex items-center gap-1 lg:gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
              activeDrawer === 'pianoroll'
                ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                : 'border-emerald-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <Piano className="w-3.5 h-3.5" />
            <span>Piano Roll</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('sequencer')}
            aria-label="Open Step Sequencer"
            title="Step Sequencer Pads"
            className={`h-8 w-8 lg:h-9 lg:w-9 rounded-xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
              activeDrawer === 'sequencer'
                ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                : 'border-emerald-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
            }`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Center Transport: REC, REV, Play/Pause, BPM, CTRL */}
        <div className="flex items-center gap-2 lg:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsRecording((r) => !r);
              onNotify(!isRecording ? 'Step Recording Armed' : 'Recording Disarmed');
            }}
            aria-label="Record toggle"
            className="flex flex-col items-center gap-0.5 cursor-pointer group"
          >
            <span
              className={`h-7 w-7 rounded-full border flex items-center justify-center transition ${
                isRecording
                  ? 'border-rose-500 bg-rose-500/20'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
              }`}
            >
              <span className={`h-3 w-3 rounded-full bg-rose-500 ${isRecording ? 'animate-pulse' : ''}`} />
            </span>
            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">REC</span>
          </button>

          <button
            type="button"
            onClick={handleRewind}
            aria-label="Rewind to start"
            className="flex flex-col items-center gap-0.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-emerald-600"
          >
            <span className="h-7 w-7 flex items-center justify-center">
              <ChevronLeft className="w-5 h-5" />
            </span>
            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">REV</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause Beat' : 'Play Beat'}
            className={`h-10 w-10 lg:h-11 lg:w-11 rounded-full bg-[#00E676] text-slate-950 flex items-center justify-center shadow-md hover:brightness-105 transition cursor-pointer ${
              isPlaying ? 'glow-active' : ''
            }`}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {/* BPM Display / Editor */}
          <div className="flex flex-col items-center">
            {editingBpm ? (
              <input
                type="number"
                min={55}
                max={200}
                value={bpmDraft}
                autoFocus
                onChange={(e) => setBpmDraft(e.target.value)}
                onBlur={() => {
                  const next = clampBpm(Number(bpmDraft));
                  onSetBpm(next);
                  setBpmDraft(String(next));
                  setEditingBpm(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const next = clampBpm(Number(bpmDraft));
                    onSetBpm(next);
                    setBpmDraft(String(next));
                    setEditingBpm(false);
                  }
                }}
                aria-label="Tempo BPM"
                className="w-14 text-center rounded border border-emerald-400 bg-white dark:bg-slate-800 text-sm font-extrabold font-mono-num text-slate-900 dark:text-white"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingBpm(true)}
                title="Click to edit BPM"
                className="text-base font-extrabold font-mono-num leading-tight text-slate-900 dark:text-white hover:text-emerald-600 cursor-pointer"
              >
                {bpm}
              </button>
            )}
            <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">BPM</span>
          </div>

          {/* CTRL Popover Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowCtrlPopover((v) => !v)}
              aria-label="Transport Controls"
              className="flex flex-col items-center gap-0.5 cursor-pointer text-slate-700 dark:text-slate-300 hover:text-emerald-600"
            >
              <span className="h-7 w-7 flex items-center justify-center">
                <MoreHorizontal className="w-5 h-5" />
              </span>
              <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">CTRL</span>
            </button>

            {showCtrlPopover && (
              <div className="absolute bottom-14 right-0 sm:left-1/2 sm:-translate-x-1/2 z-40 w-64 rounded-2xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Transport &amp; Timing
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCtrlPopover(false)}
                    aria-label="Close Transport Controls"
                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">BPM</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetBpm(clampBpm(bpm - 2))}
                      className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-9 text-center font-mono-num font-bold">{bpm}</span>
                    <button
                      type="button"
                      onClick={() => onSetBpm(clampBpm(bpm + 2))}
                      className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <label className="block text-xs text-slate-700 dark:text-slate-300">
                  <span className="flex justify-between font-semibold">
                    <span>Swing</span>
                    <span className="font-mono-num">{swing}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={65}
                    value={swing}
                    onChange={(e) => onSetSwing(clampSwing(Number(e.target.value)))}
                    className="w-full accent-emerald-500 mt-1 cursor-pointer"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setMetronomeEnabled((m) => !m)}
                    className={`py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      metronomeEnabled
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Metronome {metronomeEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoopEnabled((l) => !l)}
                    className={`py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      loopEnabled
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Loop {loopEnabled ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Grid Steps</span>
                  <div className="flex rounded-lg border border-emerald-200 dark:border-slate-700 p-0.5">
                    <button
                      type="button"
                      onClick={() => onSetStepCount(16)}
                      className={`px-2 py-1 rounded font-bold cursor-pointer ${
                        stepCount === 16 ? 'bg-[#00E676] text-slate-950' : 'text-slate-500'
                      }`}
                    >
                      16
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetStepCount(32)}
                      className={`px-2 py-1 rounded font-bold cursor-pointer ${
                        stepCount === 32 ? 'bg-[#00E676] text-slate-950' : 'text-slate-500'
                      }`}
                    >
                      32
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Dock: PREVIEW, Real Audio Peak Meter, X Close */}
        <div className="flex items-center gap-1.5 lg:gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePreviewToggle}
            className={`h-8 lg:h-9 px-2.5 lg:px-3.5 rounded-xl border text-[11px] lg:text-xs font-bold tracking-wide transition cursor-pointer whitespace-nowrap ${
              previewActive && isPlaying
                ? 'border-[#00C853] bg-[#00E676] text-slate-950'
                : 'border-emerald-300 dark:border-emerald-700 bg-[#E8FFF3] dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 hover:bg-emerald-100'
            }`}
          >
            PREVIEW
          </button>

          <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono-num text-slate-600 dark:text-slate-400">
            <div className="flex flex-col gap-0.5 w-20">
              <div className="flex justify-between">
                <span>LEVEL</span>
                <span>{livePeakPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#00C853] transition-all duration-75"
                  style={{ width: `${livePeakPct}%` }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <span>STEP {String(currentStep + 1).padStart(2, '0')}/{stepCount}</span>
              <span className="text-[10px] text-slate-400">{tracks.length} LAYERS</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              pausePlayback();
              onExitStudio();
            }}
            aria-label="Exit Studio to Home"
            title="Exit Studio"
            className="h-8 w-8 lg:h-9 lg:w-9 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* Modals & Full-Screen Layers */}
      {activeDrawer === 'pianoroll' && (
        <PianoRollPanel
          tracks={tracks}
          initialTrackId={pianoRollTargetTrackId}
          stepCount={stepCount}
          currentStep={currentStep}
          currentBar={currentBar}
          totalBars={totalBars}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          onSeekStep={seekToStep}
          onSeekBar={(barIdx) => seekToBar(barIdx, 0)}
          scaleRoot={scaleRoot}
          scaleType={scaleType}
          onChangeScale={onChangeScale}
          onUpdateTrack={onUpdateTrack}
          onClose={() => setActiveDrawer('none')}
        />
      )}

      <AddTrackModal
        isOpen={showAddTrack}
        onClose={() => setShowAddTrack(false)}
        onAddTrack={(type, preset) => {
          onAddTrack(type, preset);
          setShowAddTrack(false);
        }}
        onCreateCustomInPianoRoll={() => {
          setShowAddTrack(false);
          handleAddCustomAtBar(0, 'customBeat');
        }}
        master={master}
        bpm={bpm}
      />

      <StudioCoachModal
        isOpen={showCoach}
        onClose={() => setShowCoach(false)}
        bpm={bpm}
      />

      <SaveExportModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        title={title}
        genre={genre}
        onSaveToGallery={onSaveToGallery}
        onExportWav={handleExportWav}
        onExportJson={handleExportJson}
        onImportJson={onImportProjectFile}
      />
    </div>
  );
};
