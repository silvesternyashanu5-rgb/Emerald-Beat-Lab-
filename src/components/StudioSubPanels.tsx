import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  Download,
  FileJson,
  FolderOpen,
  Lightbulb,
  Pause,
  Piano,
  Play,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CustomWaveform, MasterParams, ScaleType, Track } from '../types/daw';
import {
  clampPianoZoom,
  clampSubdivide,
  DEFAULT_CUSTOM_SYNTH,
  DRUM_KIT_LABELS,
  duplicatePianoNoteToNext,
  fillStepRoll,
  formatMidiNote,
  generateTrackTypeMotif,
  humanizePatternVelocity,
  isNoteInScale,
  movePianoNote,
  NOTE_NAMES,
  PIANO_NOTES,
  reversePatternSteps,
  setPianoNoteSubdivide,
  shiftPatternSteps,
  updatePianoNoteProps,
} from '../utils/dawLogic';
import { audioEngine } from '../audio/BeatAudioEngine';

/* ==================== 1. MIXER PANEL ==================== */
interface MixerPanelProps {
  tracks: Track[];
  onUpdateTrack: (id: string, patch: Partial<Track>) => void;
  onClose: () => void;
}

export const MixerPanel: React.FC<MixerPanelProps> = ({ tracks, onUpdateTrack, onClose }) => {
  return (
    <div className="border-t border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
            Channel Mixer
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {tracks.length} active {tracks.length === 1 ? 'layer' : 'layers'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Mixer"
          className="h-7 w-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {tracks.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
          No tracks in the studio yet. Click + Add Track to add drums, 808s, or melodies.
        </p>
      ) : (
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
          {tracks.map((trk, idx) => (
            <div
              key={trk.id}
              className="w-36 shrink-0 rounded-xl border border-emerald-200/80 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/80 p-2.5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: trk.color }}
                />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {idx + 1}. {trk.name}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateTrack(trk.id, { muted: !trk.muted })}
                  className={`flex-1 h-7 rounded-md text-[11px] font-bold cursor-pointer transition ${
                    trk.muted
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTrack(trk.id, { solo: !trk.solo })}
                  className={`flex-1 h-7 rounded-md text-[11px] font-bold cursor-pointer transition ${
                    trk.solo
                      ? 'bg-[#00E676] text-slate-950'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  S
                </button>
              </div>

              <label className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-col gap-0.5">
                <span className="flex justify-between font-mono-num">
                  <span>Vol</span>
                  <span>{Math.round(trk.vol * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(trk.vol * 100)}
                  onChange={(e) => onUpdateTrack(trk.id, { vol: Number(e.target.value) / 100 })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>

              <label className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-col gap-0.5">
                <span className="flex justify-between font-mono-num">
                  <span>Pan</span>
                  <span>{trk.pan === 0 ? 'C' : trk.pan > 0 ? `R${Math.round(trk.pan * 100)}` : `L${Math.round(Math.abs(trk.pan) * 100)}`}</span>
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={Math.round(trk.pan * 100)}
                  onChange={(e) => onUpdateTrack(trk.id, { pan: Number(e.target.value) / 100 })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== 2. MASTER & LAYER FX PANEL ==================== */
interface FxPanelProps {
  tracks: Track[];
  master: MasterParams;
  isPlaying: boolean;
  onUpdateMaster: (patch: Partial<MasterParams>) => void;
  onUpdateTrack: (id: string, patch: Partial<Track>) => void;
  onClose: () => void;
}

export const FxPanel: React.FC<FxPanelProps> = ({
  tracks,
  master,
  isPlaying,
  onUpdateMaster,
  onUpdateTrack,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(tracks[0]?.id || '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!tracks.some((t) => t.id === selectedId)) {
      setSelectedId(tracks[0]?.id || '');
    }
  }, [tracks, selectedId]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(0, 200, 83, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          const analyser = audioEngine.getAnalyser();
          if (analyser && isPlaying) {
            const data = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteTimeDomainData(data);
            ctx.strokeStyle = '#00C853';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const step = w / data.length;
            for (let i = 0; i < data.length; i++) {
              const x = i * step;
              const y = ((data[i] / 128) * h) / 2;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const activeTrack = tracks.find((t) => t.id === selectedId);

  return (
    <div className="border-t border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <div className="flex items-center justify-between mb-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
          Master &amp; Layer FX Rack
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close FX Rack"
          className="h-7 w-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Master Bus */}
        <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3 space-y-2">
          <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Master Bus</div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
              <span className="flex justify-between font-mono-num">
                <span>Master Vol</span>
                <span>{Math.round(master.vol * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(master.vol * 100)}
                onChange={(e) => onUpdateMaster({ vol: Number(e.target.value) / 100 })}
                className="accent-emerald-500 cursor-pointer"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
              <span className="flex justify-between font-mono-num">
                <span>Low-Pass</span>
                <span>{(master.lpf / 1000).toFixed(1)}k</span>
              </span>
              <input
                type="range"
                min={400}
                max={18000}
                step={100}
                value={master.lpf}
                onChange={(e) => onUpdateMaster({ lpf: Number(e.target.value) })}
                className="accent-emerald-500 cursor-pointer"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
              <span className="flex justify-between font-mono-num">
                <span>Delay Mix</span>
                <span>{Math.round(master.delayMix * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={75}
                value={Math.round(master.delayMix * 100)}
                onChange={(e) => onUpdateMaster({ delayMix: Number(e.target.value) / 100 })}
                className="accent-emerald-500 cursor-pointer"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
              <span className="flex justify-between font-mono-num">
                <span>Reverb</span>
                <span>{Math.round(master.reverbMix * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={80}
                value={Math.round(master.reverbMix * 100)}
                onChange={(e) => onUpdateMaster({ reverbMix: Number(e.target.value) / 100 })}
                className="accent-emerald-500 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Selected Track FX */}
        <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">Layer Filter &amp; Drive</span>
            {tracks.length > 0 && (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Select track for FX"
                className="rounded-lg border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {activeTrack ? (
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
                <span className="flex justify-between font-mono-num">
                  <span>Cutoff</span>
                  <span>{(activeTrack.cutoff / 1000).toFixed(1)}k</span>
                </span>
                <input
                  type="range"
                  min={200}
                  max={14000}
                  step={50}
                  value={activeTrack.cutoff}
                  onChange={(e) => onUpdateTrack(activeTrack.id, { cutoff: Number(e.target.value) })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
                <span className="flex justify-between font-mono-num">
                  <span>Drive</span>
                  <span>{Math.round(activeTrack.drive * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(activeTrack.drive * 100)}
                  onChange={(e) => onUpdateTrack(activeTrack.id, { drive: Number(e.target.value) / 100 })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
                <span className="flex justify-between font-mono-num">
                  <span>FX Send</span>
                  <span>{Math.round(activeTrack.send * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(activeTrack.send * 100)}
                  onChange={(e) => onUpdateTrack(activeTrack.id, { send: Number(e.target.value) / 100 })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-0.5 text-slate-700 dark:text-slate-300">
                <span className="flex justify-between font-mono-num">
                  <span>Pitch (st)</span>
                  <span>{activeTrack.pitch}</span>
                </span>
                <input
                  type="range"
                  min={-24}
                  max={24}
                  value={activeTrack.pitch}
                  onChange={(e) => onUpdateTrack(activeTrack.id, { pitch: Number(e.target.value) })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-3">Add a track layer to shape its filter and drive.</p>
          )}
        </div>

        {/* Live Oscilloscope */}
        <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-900 dark:text-emerald-300">Master Scope</span>
            <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
              {isPlaying ? 'Live Signal' : 'Standby'}
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={360}
            height={78}
            className="w-full h-20 rounded-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-700 mt-1.5"
          />
        </div>
      </div>
    </div>
  );
};

/* ==================== 3. PIANO ROLL PANEL ==================== */
interface PianoRollPanelProps {
  tracks: Track[];
  initialTrackId?: string | null;
  stepCount: 16 | 32;
  currentStep: number;
  currentBar?: number;
  totalBars?: number;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onSeekStep?: (stepIdx: number) => void;
  onSeekBar?: (barIdx: number) => void;
  scaleRoot: number;
  scaleType: ScaleType;
  onChangeScale: (root: number, scale: ScaleType) => void;
  onUpdateTrack: (id: string, patch: Partial<Track>) => void;
  onClose: () => void;
}

export const PianoRollPanel: React.FC<PianoRollPanelProps> = ({
  tracks,
  initialTrackId,
  stepCount,
  currentStep,
  currentBar = 0,
  totalBars = 48,
  isPlaying = false,
  onTogglePlay,
  onSeekStep,
  onSeekBar,
  scaleRoot,
  scaleType,
  onChangeScale,
  onUpdateTrack,
  onClose,
}) => {
  const playableTracks = tracks.filter((t) => t.clipKind !== 'auto');
  const [selectedId, setSelectedId] = useState<string>(
    initialTrackId && playableTracks.some((t) => t.id === initialTrackId)
      ? initialTrackId
      : playableTracks[0]?.id || ''
  );
  const [zoom, setZoom] = useState<number>(1);
  // Default Sound Shape & Pattern Tools strips collapsed on short landscape phones so the full note grid shows immediately
  const [showSoundMaker, setShowSoundMaker] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight >= 640;
  });
  const [showToolsStrip, setShowToolsStrip] = useState<boolean>(false);
  const [isScrubbingStep, setIsScrubbingStep] = useState<boolean>(false);
  const [jumpStepInput, setJumpStepInput] = useState<string>(String(currentStep + 1));
  const [selectedNote, setSelectedNote] = useState<{ stepIdx: number; midi: number } | null>(null);
  const [dragState, setDragState] = useState<{
    fromStep: number;
    fromMidi: number;
    targetStep: number;
    targetMidi: number;
    startX: number;
    startY: number;
    stepPx: number;
    hasMoved: boolean;
  } | null>(null);

  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setJumpStepInput(String(currentStep + 1));
  }, [currentStep]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (initialTrackId && playableTracks.some((t) => t.id === initialTrackId)) {
      setSelectedId(initialTrackId);
    }
  }, [initialTrackId, tracks]);

  useEffect(() => {
    if (!playableTracks.some((t) => t.id === selectedId)) {
      setSelectedId(playableTracks[0]?.id || '');
    }
  }, [tracks, selectedId]);

  const activeTrack = playableTracks.find((t) => t.id === selectedId);
  const isDrumKit = activeTrack?.type === 'drumKit';
  const keyColWidth = isDrumKit ? 96 : 60;
  const trackModeHint = isDrumKit
    ? 'Drum Kit Map · C2–B3 kit pieces'
    : activeTrack?.category === 'Drums & 808'
      ? 'Drums & 808 · Pitch-tuned'
      : activeTrack?.category === 'Bass & Sub'
        ? 'Bass & Sub · Low register'
        : 'Melody & Audio · Scale-guided';
  const colWidth = Math.round(30 * zoom);
  const rowHeight = Math.round(24 * zoom);

  // Center scroll near the first active note (or G4) when opening or switching track
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const box = scrollBoxRef.current;
      if (!box || !activeTrack) return;
      const firstActive = activeTrack.steps.find((s) => s.active);
      const focusMidi = firstActive ? firstActive.note : 67;
      const rowIdx = PIANO_NOTES.findIndex((n) => n.midi === focusMidi);
      if (rowIdx >= 0) {
        const targetTop = Math.max(0, rowIdx * rowHeight - box.clientHeight / 2 + rowHeight);
        box.scrollTop = targetTop;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedId, rowHeight]);

  useEffect(() => {
    if (!selectedNote || !activeTrack) return;
    const st = activeTrack.steps[selectedNote.stepIdx];
    if (!st || !st.active || st.note !== selectedNote.midi) {
      setSelectedNote(null);
    }
  }, [activeTrack, selectedNote]);

  const placeNote = (stepIdx: number, midi: number) => {
    if (!activeTrack) return;
    audioEngine.ensureContext();
    const nextSteps = [...activeTrack.steps];
    nextSteps[stepIdx] = { active: true, note: midi, vel: 0.88, subdivide: 1, chance: 1 };
    audioEngine.triggerStepWithSubdivisions(
      activeTrack,
      nextSteps[stepIdx],
      audioEngine.getCurrentTime(),
      0.14,
      undefined,
      true
    );
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    setSelectedNote({ stepIdx, midi });
  };

  const removeNote = (stepIdx: number) => {
    if (!activeTrack) return;
    const nextSteps = [...activeTrack.steps];
    const existing = nextSteps[stepIdx];
    if (existing) {
      nextSteps[stepIdx] = { ...existing, active: false, subdivide: 1, chance: 1 };
      onUpdateTrack(activeTrack.id, { steps: nextSteps });
    }
    setSelectedNote(null);
  };

  const handleSetSubdivide = (stepIdx: number, div: 1 | 2 | 3 | 4) => {
    if (!activeTrack) return;
    const nextSteps = setPianoNoteSubdivide(activeTrack.steps, stepIdx, div);
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    audioEngine.ensureContext();
    const cell = nextSteps[stepIdx];
    if (cell?.active) {
      audioEngine.triggerStepWithSubdivisions(
        activeTrack,
        cell,
        audioEngine.getCurrentTime(),
        0.18,
        undefined,
        true
      );
    }
  };

  const handleUpdateSelectedNote = (
    patch: Partial<{ vel: number; note: number; subdivide: 1 | 2 | 3 | 4; chance: number }>
  ) => {
    if (!activeTrack || !selectedNote) return;
    const nextSteps = updatePianoNoteProps(activeTrack.steps, selectedNote.stepIdx, patch);
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    const nextCell = nextSteps[selectedNote.stepIdx];
    if (patch.note !== undefined && nextCell?.active) {
      setSelectedNote({ stepIdx: selectedNote.stepIdx, midi: nextCell.note });
      audioEngine.ensureContext();
      audioEngine.triggerStepWithSubdivisions(
        activeTrack,
        nextCell,
        audioEngine.getCurrentTime(),
        0.14,
        undefined,
        true
      );
    }
  };

  const handleDuplicateSelected = () => {
    if (!activeTrack || !selectedNote) return;
    const res = duplicatePianoNoteToNext(activeTrack.steps, selectedNote.stepIdx, stepCount);
    if (!res) return;
    onUpdateTrack(activeTrack.id, { steps: res.steps });
    setSelectedNote({ stepIdx: res.newStepIdx, midi: res.steps[res.newStepIdx].note });
    audioEngine.ensureContext();
    audioEngine.triggerStepWithSubdivisions(
      activeTrack,
      res.steps[res.newStepIdx],
      audioEngine.getCurrentTime(),
      0.14,
      undefined,
      true
    );
  };

  const handleFillRollSelected = () => {
    if (!activeTrack || !selectedNote) return;
    const currentDiv = clampSubdivide(activeTrack.steps[selectedNote.stepIdx]?.subdivide);
    const nextDiv: 1 | 2 | 3 | 4 = currentDiv === 1 ? 3 : currentDiv;
    const nextSteps = fillStepRoll(
      activeTrack.steps,
      selectedNote.stepIdx,
      selectedNote.midi,
      4,
      nextDiv,
      stepCount
    );
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    audioEngine.ensureContext();
    for (let i = 0; i < 4; i++) {
      const idx = (selectedNote.stepIdx + i) % stepCount;
      audioEngine.triggerStepWithSubdivisions(
        activeTrack,
        nextSteps[idx],
        audioEngine.getCurrentTime() + i * 0.13,
        0.13,
        undefined,
        true
      );
    }
  };

  const nudgeSelectedNote = (dStep: number, dPitch: number) => {
    if (!activeTrack || !selectedNote) return;
    const targetStep = Math.max(0, Math.min(stepCount - 1, selectedNote.stepIdx + dStep));
    const currentRow = PIANO_NOTES.findIndex((n) => n.midi === selectedNote.midi);
    const nextRow = Math.max(0, Math.min(PIANO_NOTES.length - 1, currentRow - dPitch));
    const targetMidi = PIANO_NOTES[nextRow]?.midi ?? selectedNote.midi;
    if (targetStep === selectedNote.stepIdx && targetMidi === selectedNote.midi) return;

    const nextSteps = movePianoNote(activeTrack.steps, selectedNote.stepIdx, targetStep, targetMidi);
    audioEngine.ensureContext();
    audioEngine.triggerStepWithSubdivisions(
      activeTrack,
      nextSteps[targetStep],
      audioEngine.getCurrentTime(),
      0.14,
      undefined,
      true
    );
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    setSelectedNote({ stepIdx: targetStep, midi: targetMidi });
  };

  const handleActiveNotePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    stepIdx: number,
    midi: number
  ) => {
    e.stopPropagation();
    const gridEl = e.currentTarget.parentElement;
    const stepPx = gridEl ? gridEl.getBoundingClientRect().width / stepCount : colWidth;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      fromStep: stepIdx,
      fromMidi: midi,
      targetStep: stepIdx,
      targetMidi: midi,
      startX: e.clientX,
      startY: e.clientY,
      stepPx,
      hasMoved: false,
    });
  };

  const handleActiveNotePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const movedEnough = dragState.hasMoved || Math.hypot(dx, dy) >= 6;
    if (!movedEnough) return;

    const stepDelta = Math.round(dx / Math.max(12, dragState.stepPx));
    const rowDelta = Math.round(dy / rowHeight);
    const originRow = PIANO_NOTES.findIndex((n) => n.midi === dragState.fromMidi);
    const targetStep = Math.max(0, Math.min(stepCount - 1, dragState.fromStep + stepDelta));
    const targetRow = Math.max(0, Math.min(PIANO_NOTES.length - 1, originRow + rowDelta));
    const targetMidi = PIANO_NOTES[targetRow]?.midi ?? dragState.fromMidi;

    if (
      targetStep !== dragState.targetStep ||
      targetMidi !== dragState.targetMidi ||
      !dragState.hasMoved
    ) {
      if (activeTrack && targetMidi !== dragState.targetMidi) {
        audioEngine.ensureContext();
        audioEngine.triggerStep(
          activeTrack,
          { active: true, note: targetMidi, vel: 0.85 },
          audioEngine.getCurrentTime(),
          0.1
        );
      }
      setDragState({
        ...dragState,
        targetStep,
        targetMidi,
        hasMoved: true,
      });
    }
  };

  const handleActiveNotePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || !activeTrack) {
      setDragState(null);
      return;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (dragState.hasMoved) {
      if (
        dragState.targetStep !== dragState.fromStep ||
        dragState.targetMidi !== dragState.fromMidi
      ) {
        const nextSteps = movePianoNote(
          activeTrack.steps,
          dragState.fromStep,
          dragState.targetStep,
          dragState.targetMidi
        );
        onUpdateTrack(activeTrack.id, { steps: nextSteps });
        setSelectedNote({ stepIdx: dragState.targetStep, midi: dragState.targetMidi });
      }
    } else {
      // Tap on existing note selects it and opens its Split (1..4) / Velocity / Pitch editor!
      const cell = activeTrack.steps[dragState.fromStep];
      audioEngine.ensureContext();
      if (cell) {
        audioEngine.triggerStepWithSubdivisions(
          activeTrack,
          cell,
          audioEngine.getCurrentTime(),
          0.16,
          undefined,
          true
        );
      }
      setSelectedNote({ stepIdx: dragState.fromStep, midi: dragState.fromMidi });
    }

    setDragState(null);
  };

  const handleAutoMotif = () => {
    if (!activeTrack) return;
    const nextSteps = generateTrackTypeMotif(activeTrack, scaleRoot, scaleType, stepCount);
    onUpdateTrack(activeTrack.id, { steps: nextSteps });
    setSelectedNote(null);
    const firstHit = nextSteps.find((s) => s.active);
    if (firstHit) {
      audioEngine.ensureContext();
      audioEngine.triggerStep(activeTrack, firstHit, audioEngine.getCurrentTime(), 0.14);
    }
  };

  const auditionKey = (midi: number) => {
    if (!activeTrack) return;
    audioEngine.ensureContext();
    audioEngine.triggerStep(
      activeTrack,
      { active: true, note: midi, vel: 0.88 },
      audioEngine.getCurrentTime(),
      0.16
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Piano Roll"
      className="fixed inset-0 z-50 bg-white dark:bg-slate-950 flex flex-col w-screen h-[100dvh] overflow-hidden"
      data-testid="piano-roll-panel"
    >
      {/* Top Toolbar — Clean responsive layout with zero clipped buttons on landscape phones */}
      <header className="shrink-0 flex items-center justify-between gap-1.5 px-2 sm:px-3 py-1.5 border-b border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-1 lg:gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar pr-1">
          <div className="hidden xl:flex items-center gap-2 shrink-0 mr-1">
            <span className="h-7 w-7 rounded-lg bg-[#00E676] text-slate-950 flex items-center justify-center">
              <Piano className="w-4 h-4" />
            </span>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Piano Roll
            </h3>
          </div>

          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause Beat' : 'Play Beat'}
              className="h-8 px-2 rounded-lg bg-[#00E676] text-slate-950 font-bold text-xs flex items-center gap-1 hover:brightness-105 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span className="hidden lg:inline">{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          )}

          {playableTracks.length > 0 && (
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Piano Roll track"
              className="h-8 rounded-lg border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 shrink-0 max-w-[116px] lg:max-w-[180px]"
            >
              {playableTracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={scaleRoot}
            onChange={(e) => onChangeScale(Number(e.target.value), scaleType)}
            aria-label="Scale root"
            className="h-8 rounded-lg border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 shrink-0"
          >
            {NOTE_NAMES.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>

          <select
            value={scaleType}
            onChange={(e) => onChangeScale(scaleRoot, e.target.value as ScaleType)}
            aria-label="Scale type"
            className="h-8 rounded-lg border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 shrink-0 max-w-[92px] lg:max-w-[125px]"
          >
            <option value="minor">Minor</option>
            <option value="harmonicMinor">Harm. Min</option>
            <option value="dorian">Dorian</option>
            <option value="major">Major</option>
            <option value="chromatic">Chromatic</option>
          </select>

          {activeTrack && (
            <button
              type="button"
              onClick={handleAutoMotif}
              className="h-8 flex items-center gap-1 rounded-lg bg-[#00E676] px-2 text-xs font-bold text-slate-950 hover:brightness-105 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Motif</span>
            </button>
          )}

          {activeTrack && (
            <button
              type="button"
              onClick={() => {
                setShowSoundMaker((s) => !s);
                setShowToolsStrip(false);
              }}
              aria-label="Custom Sound Maker"
              aria-pressed={showSoundMaker}
              className={`h-8 flex items-center gap-1 rounded-lg border px-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                showSoundMaker
                  ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                  : 'border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Sound</span>
            </button>
          )}

          {activeTrack && (
            <button
              type="button"
              onClick={() => {
                setShowToolsStrip((s) => !s);
                setShowSoundMaker(false);
              }}
              aria-label="Pattern Tools"
              aria-pressed={showToolsStrip}
              className={`h-8 flex items-center gap-1 rounded-lg border px-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                showToolsStrip
                  ? 'border-[#00C853] bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200'
                  : 'border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Tools</span>
            </button>
          )}
        </div>

        {/* Right Controls: Zoom Out / Reset / Zoom In + Close */}
        <div className="flex items-center gap-1 shrink-0 pl-1.5 border-l border-emerald-100 dark:border-slate-800">
          <div
            className="flex items-center rounded-lg border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 p-0.5"
            role="group"
            aria-label="Piano Roll Zoom Controls"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => clampPianoZoom(z - 0.2))}
              disabled={zoom <= 0.6}
              aria-label="Zoom out Piano Roll"
              title="Zoom Out"
              className="h-7 w-6 flex items-center justify-center rounded text-slate-700 dark:text-slate-200 hover:bg-emerald-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label="Reset Piano Roll Zoom"
              title="Reset Zoom to 100%"
              className="px-1 text-[10px] font-mono-num font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clampPianoZoom(z + 0.2))}
              disabled={zoom >= 2.2}
              aria-label="Zoom in Piano Roll"
              title="Zoom In"
              className="h-7 w-6 flex items-center justify-center rounded text-slate-700 dark:text-slate-200 hover:bg-emerald-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Piano Roll"
            className="h-8 px-2 flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden lg:inline">Done</span>
          </button>
        </div>
      </header>

      {/* Custom Beat Sound Designer Strip (collapsible so landscape phones get max grid rows) */}
      {activeTrack && showSoundMaker && (() => {
        const synth = activeTrack.customSynth || DEFAULT_CUSTOM_SYNTH;
        const updateCustomSynth = (patch: Partial<typeof synth>) => {
          const nextSynth = { ...synth, ...patch };
          const updatedTrack: Track = {
            ...activeTrack,
            type: 'customBeat',
            clipLabel: activeTrack.type === 'customBeat' ? activeTrack.clipLabel : `${activeTrack.name} (Custom)`,
            customSynth: nextSynth,
          };
          onUpdateTrack(activeTrack.id, {
            type: 'customBeat',
            clipLabel: updatedTrack.clipLabel,
            customSynth: nextSynth,
          });
          audioEngine.ensureContext();
          audioEngine.triggerStep(
            updatedTrack,
            { active: true, note: selectedNote?.midi ?? 69, vel: 0.9 },
            audioEngine.getCurrentTime(),
            0.14
          );
        };

        return (
          <div
            className="shrink-0 border-b border-emerald-200 dark:border-slate-800 bg-[#F4FDF8] dark:bg-slate-800/70 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-3 text-[11px] overflow-x-auto no-scrollbar"
            data-testid="custom-sound-maker"
          >
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-bold text-emerald-950 dark:text-emerald-300">Shape:</span>
              {(['sine', 'triangle', 'sawtooth', 'square'] as CustomWaveform[]).map((wf) => (
                <button
                  key={wf}
                  type="button"
                  onClick={() => updateCustomSynth({ waveform: wf })}
                  className={`px-2 py-0.5 rounded-md font-semibold capitalize cursor-pointer border ${
                    synth.waveform === wf && activeTrack.type === 'customBeat'
                      ? 'border-[#00C853] bg-[#00E676] text-slate-950'
                      : 'border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {wf}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="font-semibold">Punch</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(synth.punch * 100)}
                  onChange={(e) => updateCustomSynth({ punch: Number(e.target.value) / 100 })}
                  aria-label="Custom beat punch"
                  className="w-16 accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <span className="font-semibold">Decay</span>
                <input
                  type="range"
                  min={80}
                  max={900}
                  step={20}
                  value={Math.round(synth.decay * 1000)}
                  onChange={(e) => updateCustomSynth({ decay: Number(e.target.value) / 1000 })}
                  aria-label="Custom beat decay"
                  className="w-16 accent-emerald-500 cursor-pointer"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  audioEngine.ensureContext();
                  audioEngine.triggerStep(
                    activeTrack,
                    { active: true, note: selectedNote?.midi ?? 69, vel: 0.92 },
                    audioEngine.getCurrentTime(),
                    0.14
                  );
                }}
                className="px-2.5 py-0.5 rounded-md bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-3 h-3" />
                <span>Test Hit</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Collapsible Pattern Tools Strip (Shift / Reverse / Humanize / Jump Step / Clear) */}
      {activeTrack && showToolsStrip && (
        <div
          className="shrink-0 border-b border-emerald-200 dark:border-slate-800 bg-[#F4FDF8] dark:bg-slate-800/70 px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-[11px] overflow-x-auto no-scrollbar"
          data-testid="piano-roll-tools-strip"
        >
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateTrack(activeTrack.id, { steps: shiftPatternSteps(activeTrack.steps, -1, stepCount) })}
              className="h-6 px-2 rounded-md border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Shift</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateTrack(activeTrack.id, { steps: shiftPatternSteps(activeTrack.steps, 1, stepCount) })}
              className="h-6 px-2 rounded-md border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <span>Shift</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateTrack(activeTrack.id, { steps: reversePatternSteps(activeTrack.steps, stepCount) })}
              className="h-6 px-2 rounded-md border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reverse</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateTrack(activeTrack.id, { steps: humanizePatternVelocity(activeTrack.steps, stepCount) })}
              className="h-6 px-2 rounded-md border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Humanize Vel
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateTrack(activeTrack.id, {
                  steps: activeTrack.steps.map((s) => ({ ...s, active: false, subdivide: 1, chance: 1 })),
                });
                setSelectedNote(null);
              }}
              className="h-6 px-2 rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target = Math.max(1, Math.min(stepCount, Number(jumpStepInput) || 1));
              onSeekStep?.(target - 1);
            }}
            className="flex items-center gap-1.5 shrink-0"
          >
            <span className="font-semibold text-slate-600 dark:text-slate-300">Jump Step</span>
            <input
              type="number"
              min={1}
              max={stepCount}
              value={jumpStepInput}
              onChange={(e) => setJumpStepInput(e.target.value)}
              aria-label="Jump to step number"
              className="w-12 h-6 rounded border border-emerald-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 text-center font-mono-num font-bold text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="h-6 px-2 rounded bg-[#00E676] text-slate-950 font-bold cursor-pointer"
            >
              Go
            </button>
            {onSeekBar && (
              <span className="ml-1 text-[10px] font-mono-num text-emerald-800 dark:text-emerald-300">
                Bar {currentBar + 1}/{totalBars}
              </span>
            )}
          </form>
        </div>
      )}

      {/* Selected Note Block Editor Bar: Split 1..4 (max 4!), Velocity, Chance, Pitch, Roll, Dup, Remove */}
      {activeTrack && (() => {
        const selectedCell = selectedNote ? activeTrack.steps[selectedNote.stepIdx] : null;
        const activeSub = clampSubdivide(selectedCell?.subdivide);
        const activeVelPct = Math.round((selectedCell?.vel ?? 0.85) * 100);
        const activeChancePct = Math.round((selectedCell?.chance ?? 1) * 100);
        const chanceCycle = [1, 0.75, 0.5, 0.25];
        const nextChance = () => {
          const cur = selectedCell?.chance ?? 1;
          const idx = chanceCycle.findIndex((c) => Math.abs(c - cur) < 0.05);
          return chanceCycle[(idx + 1) % chanceCycle.length];
        };

        return (
          <div
            className={`shrink-0 items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 border-b border-emerald-200 dark:border-slate-800 text-[11px] ${
              selectedNote
                ? 'flex overflow-x-auto no-scrollbar bg-[#E8FFF3] dark:bg-emerald-950/60'
                : 'hidden [@media(min-height:560px)]:flex bg-white dark:bg-slate-900'
            }`}
            data-testid="piano-note-editor-bar"
          >
            {selectedNote && selectedCell ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-extrabold text-emerald-950 dark:text-emerald-200 font-mono-num whitespace-nowrap">
                  {formatMidiNote(selectedNote.midi)} · S{selectedNote.stepIdx + 1}
                </span>

                {/* Split Note Block into 1, 2, 3, or 4 (MAX 4) */}
                <div
                  className="flex items-center gap-0.5 rounded-lg border border-emerald-400/80 dark:border-emerald-700 bg-white dark:bg-slate-900 p-0.5"
                  role="group"
                  aria-label="Split note block up to 4"
                >
                  <span className="px-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    Split
                  </span>
                  {([1, 2, 3, 4] as const).map((div) => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => handleSetSubdivide(selectedNote.stepIdx, div)}
                      aria-label={`Split note into ${div}`}
                      aria-pressed={activeSub === div}
                      data-testid={`note-split-${div}`}
                      className={`h-6 w-6 rounded text-[11px] font-extrabold font-mono-num cursor-pointer transition ${
                        activeSub === div
                          ? 'bg-[#00E676] text-slate-950 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {div}
                    </button>
                  ))}
                </div>

                {/* Velocity Slider */}
                <label className="flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-1.5 h-7 shrink-0">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Vel</span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={activeVelPct}
                    onChange={(e) => handleUpdateSelectedNote({ vel: Number(e.target.value) / 100 })}
                    aria-label="Note velocity"
                    className="w-14 accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono-num font-bold text-slate-700 dark:text-slate-200 w-7 text-right">
                    {activeVelPct}%
                  </span>
                </label>

                {/* Trigger Chance */}
                <button
                  type="button"
                  onClick={() => handleUpdateSelectedNote({ chance: nextChance() })}
                  title="Tap to cycle hit probability"
                  className="h-7 px-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-[10px] font-mono-num font-bold text-emerald-900 dark:text-emerald-200 cursor-pointer whitespace-nowrap"
                >
                  {activeChancePct}% Hit
                </button>

                {/* Fill 4-step roll */}
                <button
                  type="button"
                  onClick={handleFillRollSelected}
                  title="Repeat split roll across next 4 steps"
                  className="h-7 px-2 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 font-bold cursor-pointer whitespace-nowrap"
                >
                  Roll x4
                </button>

                {/* Duplicate to next step */}
                <button
                  type="button"
                  onClick={handleDuplicateSelected}
                  aria-label="Duplicate note to next step"
                  title="Duplicate to next step"
                  className="h-7 px-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Dup</span>
                </button>

                {/* Octave & Nudge */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleUpdateSelectedNote({ note: selectedNote.midi - 12 })}
                    aria-label="Octave down"
                    className="h-7 px-1.5 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-[10px] font-bold cursor-pointer"
                  >
                    -8v
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateSelectedNote({ note: selectedNote.midi + 12 })}
                    aria-label="Octave up"
                    className="h-7 px-1.5 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-[10px] font-bold cursor-pointer"
                  >
                    +8v
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeSelectedNote(-1, 0)}
                    aria-label="Move note left"
                    className="h-7 w-6 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeSelectedNote(1, 0)}
                    aria-label="Move note right"
                    className="h-7 w-6 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeSelectedNote(0, 1)}
                    aria-label="Move note up"
                    className="h-7 w-6 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeSelectedNote(0, -1)}
                    aria-label="Move note down"
                    className="h-7 w-6 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeNote(selectedNote.stepIdx)}
                  aria-label="Delete selected note"
                  className="h-7 px-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedNote(null)}
                  aria-label="Deselect note"
                  className="h-7 w-7 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                Tap/drag step numbers above to jump playhead · Tap any green block to Split (1–4), adjust Velocity, Roll &amp; Octave
              </span>
            )}
            {!selectedNote && (
              <span className="font-mono-num text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                {trackModeHint} · {activeTrack.steps.filter((s) => s.active).length} notes · {stepCount} steps
              </span>
            )}
          </div>
        );
      })()}

      {/* Full-Height Scrollable Piano Roll Grid */}
      {!activeTrack ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
          <Piano className="w-10 h-10 text-emerald-400" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Add a melody, 808, or drum track to edit notes in the Piano Roll.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#00E676] text-slate-950 text-xs font-bold cursor-pointer"
          >
            Back to Studio
          </button>
        </div>
      ) : (
        <div
          ref={scrollBoxRef}
          className="flex-1 min-h-0 overflow-auto bg-white dark:bg-slate-950"
          data-testid="piano-roll-grid"
        >
          <div style={{ minWidth: '100%', width: `${keyColWidth + stepCount * colWidth}px` }}>
            {/* Sticky Step Ruler Header — Tap or Drag to Move Playhead to Any Step Number */}
            <div className="sticky top-0 z-20 flex border-b border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div
                style={{ width: `${keyColWidth}px` }}
                className="sticky left-0 z-30 shrink-0 px-2 py-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border-r border-emerald-200 dark:border-slate-700 flex items-center justify-between"
              >
                <span>{isDrumKit ? 'KIT' : 'NOTE'}</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono-num">
                  {currentStep + 1}
                </span>
              </div>
              <div
                className="flex-1 grid select-none touch-none cursor-ew-resize"
                style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(${colWidth}px, 1fr))` }}
                data-testid="piano-step-ruler"
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const target = Math.floor(ratio * stepCount);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsScrubbingStep(true);
                  onSeekStep?.(target);
                }}
                onPointerMove={(e) => {
                  if (!isScrubbingStep) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  const target = Math.floor(ratio * stepCount);
                  if (target !== currentStep) {
                    onSeekStep?.(target);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  setIsScrubbingStep(false);
                }}
                onPointerCancel={() => setIsScrubbingStep(false)}
              >
                {Array.from({ length: stepCount }, (_, sIdx) => (
                  <div
                    key={sIdx}
                    title={`Jump playhead to Step ${sIdx + 1}`}
                    className={`py-1.5 text-center text-[10px] font-mono-num font-bold border-r border-emerald-100 dark:border-slate-800 transition ${
                      sIdx === currentStep
                        ? 'bg-[#00E676] text-slate-950 font-extrabold'
                        : sIdx % 4 === 0
                          ? 'bg-[#F4FDF8] dark:bg-slate-800 text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sIdx + 1}
                  </div>
                ))}
              </div>
            </div>

            {/* Piano Key Rows (All C2 - C6 notes) */}
            {PIANO_NOTES.map((pNote) => {
              const kitPiece = isDrumKit ? DRUM_KIT_LABELS[pNote.midi] : undefined;
              const inScale = isDrumKit ? Boolean(kitPiece) : isNoteInScale(pNote.noteIndex, scaleRoot, scaleType);
              const isC = pNote.noteIndex === 0;
              return (
                <div
                  key={pNote.midi}
                  className={`flex border-b ${
                    isC
                      ? 'border-emerald-300 dark:border-emerald-900/70'
                      : 'border-emerald-100/70 dark:border-slate-800'
                  }`}
                  style={{ height: `${rowHeight}px` }}
                >
                  <button
                    type="button"
                    onClick={() => auditionKey(pNote.midi)}
                    aria-label={kitPiece ? `Play ${kitPiece} (${pNote.label})` : `Play key ${pNote.label}`}
                    style={{ width: `${keyColWidth}px` }}
                    className={`sticky left-0 z-10 shrink-0 px-2 text-[10px] font-mono-num font-bold flex items-center justify-between gap-1 border-r border-emerald-200 dark:border-slate-700 cursor-pointer active:brightness-90 ${
                      kitPiece
                        ? pNote.midi % 2 === 0
                          ? 'bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200 hover:bg-[#d5fbe6]'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-emerald-50'
                        : pNote.isBlack
                          ? 'bg-slate-900 text-emerald-300 hover:bg-slate-800'
                          : inScale
                            ? 'bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-950 dark:text-emerald-200 hover:bg-[#d5fbe6]'
                            : 'bg-white dark:bg-slate-900 text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    {kitPiece ? (
                      <>
                        <span className="truncate font-sans font-bold text-[10px]">{kitPiece}</span>
                        <span className="text-[9px] opacity-65 shrink-0">{pNote.label}</span>
                      </>
                    ) : (
                      <span>{pNote.label}</span>
                    )}
                  </button>
                  <div
                    className="flex-1 grid"
                    style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(${colWidth}px, 1fr))` }}
                  >
                    {Array.from({ length: stepCount }, (_, sIdx) => {
                      const st = activeTrack.steps[sIdx];
                      const active = Boolean(st && st.active && st.note === pNote.midi);
                      const isDragOrigin =
                        dragState?.hasMoved &&
                        dragState.fromStep === sIdx &&
                        dragState.fromMidi === pNote.midi;
                      const isDragTarget =
                        dragState?.hasMoved &&
                        dragState.targetStep === sIdx &&
                        dragState.targetMidi === pNote.midi;
                      const isSelected =
                        selectedNote?.stepIdx === sIdx && selectedNote?.midi === pNote.midi;
                      const isPlayhead = sIdx === currentStep;

                      if (active) {
                        const subCount = clampSubdivide(st?.subdivide);
                        const velOpacity = 0.55 + 0.45 * Math.max(0, Math.min(1, st?.vel ?? 0.88));
                        const hasChance = typeof st?.chance === 'number' && st.chance < 1;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onPointerDown={(e) => handleActiveNotePointerDown(e, sIdx, pNote.midi)}
                            onPointerMove={handleActiveNotePointerMove}
                            onPointerUp={handleActiveNotePointerUp}
                            onPointerCancel={() => setDragState(null)}
                            aria-label={
                              kitPiece
                                ? `Active ${kitPiece} (${pNote.label}) step ${sIdx + 1}${subCount > 1 ? ` split ${subCount}` : ''}`
                                : `Active note ${pNote.label} step ${sIdx + 1}${subCount > 1 ? ` split ${subCount}` : ''}`
                            }
                            style={{ height: `${rowHeight}px` }}
                            className={`touch-none border-r border-emerald-600/50 transition cursor-grab active:cursor-grabbing relative overflow-hidden p-0.5 flex items-stretch gap-[2px] ${
                              isDragOrigin
                                ? 'bg-emerald-300/60 border-dashed'
                                : isSelected
                                  ? 'bg-emerald-950/90 dark:bg-white ring-2 ring-inset ring-slate-950 dark:ring-white'
                                  : 'bg-emerald-900/10 dark:bg-emerald-950/80'
                            }`}
                          >
                            {Array.from({ length: subCount }, (_, subIdx) => (
                              <span
                                key={subIdx}
                                style={{ opacity: velOpacity }}
                                className={`flex-1 rounded-[3px] flex items-center justify-center pointer-events-none ${
                                  isSelected ? 'bg-[#00E676]' : 'bg-[#00E676]'
                                } ${hasChance ? 'outline-1 outline-dashed outline-slate-950/50' : ''}`}
                              >
                                {subCount === 1 && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950/35" />
                                )}
                              </span>
                            ))}
                            {subCount > 1 && (
                              <span className="pointer-events-none absolute -top-0.5 right-0.5 text-[7px] font-black text-slate-950/80 leading-none">
                                {subCount}
                              </span>
                            )}
                          </button>
                        );
                      }

                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => placeNote(sIdx, pNote.midi)}
                          aria-label={
                            kitPiece
                              ? `${kitPiece} (${pNote.label}) step ${sIdx + 1}`
                              : `${pNote.label} step ${sIdx + 1}`
                          }
                          style={{ height: `${rowHeight}px` }}
                          className={`border-r transition cursor-pointer ${
                            sIdx % 4 === 3
                              ? 'border-emerald-200 dark:border-slate-700'
                              : 'border-emerald-100 dark:border-slate-800'
                          } ${
                            isDragTarget
                              ? 'bg-[#00E676]/75 ring-2 ring-inset ring-emerald-700'
                              : isPlayhead
                                ? 'bg-emerald-100/80 dark:bg-emerald-900/40'
                                : !inScale
                                  ? 'bg-slate-50 dark:bg-slate-950/70'
                                  : sIdx % 4 === 0
                                    ? 'bg-[#F5FDF9] dark:bg-slate-900'
                                    : 'bg-white dark:bg-slate-900/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== 4. STEP SEQUENCER (+) PANEL ==================== */
interface SequencerPanelProps {
  tracks: Track[];
  stepCount: 16 | 32;
  currentStep: number;
  onUpdateTrack: (id: string, patch: Partial<Track>) => void;
  onClose: () => void;
}

export const SequencerPanel: React.FC<SequencerPanelProps> = ({
  tracks,
  stepCount,
  currentStep,
  onUpdateTrack,
  onClose,
}) => {
  const playableTracks = tracks.filter((t) => t.clipKind !== 'auto');

  const toggleStep = (trk: Track, sIdx: number) => {
    audioEngine.ensureContext();
    const nextSteps = [...trk.steps];
    const current = nextSteps[sIdx] || { active: false, vel: 0.88, note: 60 };
    const nextActive = !current.active;
    nextSteps[sIdx] = { ...current, active: nextActive };
    if (nextActive) {
      audioEngine.triggerStep(trk, nextSteps[sIdx], audioEngine.getCurrentTime(), 0.12);
    }
    onUpdateTrack(trk.id, { steps: nextSteps });
  };

  return (
    <div className="border-t border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
            Step Beat Sequencer ({stepCount} Steps)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap pads to program kicks, snares, hats, and 808 hits
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Step Sequencer"
          className="h-7 w-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {playableTracks.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
          No drum or instrument tracks yet. Click + Add Track above to add an 808 Kick or Snare.
        </p>
      ) : (
        <div className="max-h-52 overflow-auto space-y-1.5">
          {playableTracks.map((trk) => (
            <div key={trk.id} className="flex items-center gap-2 min-w-[680px]">
              <div className="w-36 shrink-0 flex items-center gap-1.5 truncate">
                <span
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: trk.color }}
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {trk.name}
                </span>
              </div>
              <div
                className="flex-1 grid gap-1"
                style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(0, 1fr))` }}
              >
                {trk.steps.slice(0, stepCount).map((st, sIdx) => {
                  const isBeat = sIdx % 4 === 0;
                  const isPlayhead = sIdx === currentStep;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => toggleStep(trk, sIdx)}
                      aria-label={`${trk.name} step ${sIdx + 1}`}
                      className={`h-8 rounded-md border text-[10px] font-mono-num font-bold transition cursor-pointer ${
                        st.active
                          ? 'bg-[#00E676] border-[#00B248] text-slate-950'
                          : isPlayhead
                            ? 'bg-emerald-200 dark:bg-emerald-900/50 border-emerald-400 text-slate-900 dark:text-white'
                            : isBeat
                              ? 'bg-[#E8FFF3] dark:bg-slate-800 border-emerald-200 dark:border-slate-700 text-emerald-900 dark:text-emerald-300'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      {st.active && trk.clipKind === 'midi' ? formatMidiNote(st.note) : sIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== 5. LAYERS (UNLIMITED) MANAGER ==================== */
interface LayersPanelProps {
  tracks: Track[];
  onDuplicateTrack: (id: string) => void;
  onDeleteTrack: (id: string) => void;
  onOpenAddTrack: () => void;
  onClose: () => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  tracks,
  onDuplicateTrack,
  onDeleteTrack,
  onOpenAddTrack,
  onClose,
}) => {
  return (
    <div className="border-t border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
            Layers ({tracks.length} / Unlimited)
          </h3>
          <button
            type="button"
            onClick={onOpenAddTrack}
            className="rounded-lg bg-[#00E676] px-2.5 py-1 text-xs font-bold text-slate-950 cursor-pointer"
          >
            + Add Layer
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Layers Manager"
          className="h-7 w-7 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {tracks.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">No layers added yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
          {tracks.map((trk, i) => (
            <div
              key={trk.id}
              className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-1.5 text-xs"
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: trk.color }} />
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {i + 1}. {trk.name}
              </span>
              <button
                type="button"
                onClick={() => onDuplicateTrack(trk.id)}
                title="Duplicate layer"
                aria-label={`Duplicate ${trk.name}`}
                className="text-slate-500 hover:text-emerald-600 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteTrack(trk.id)}
                title="Remove layer"
                aria-label={`Remove ${trk.name}`}
                className="text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== 6. STUDIO COACH MODAL ==================== */
interface StudioCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  bpm: number;
}

export const StudioCoachModal: React.FC<StudioCoachModalProps> = ({ isOpen, onClose, bpm }) => {
  if (!isOpen) return null;
  const barSec = ((60 / bpm) * 4).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Coach"
    >
      <div className="w-full max-w-xl rounded-2xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Studio Coach</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Arrangement &amp; punch tips at {bpm} BPM (~{barSec}s per bar)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio Coach"
            className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
          <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3">
            <div className="font-bold text-slate-900 dark:text-white">1. First 5 Seconds Hook (Bars 1–4)</div>
            <p className="mt-1">Lead with Dream Bell, Flute Diminuendo, or Lush Strings to set the mood before the drums hit.</p>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3">
            <div className="font-bold text-slate-900 dark:text-white">2. Hook &amp; 808 Drop (Bar 5+)</div>
            <p className="mt-1">Bring in 808 Kick &amp; Perc plus Sub Bounce 808 together, while keeping reverb send low on sub bass for maximum punch.</p>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-3">
            <div className="font-bold text-slate-900 dark:text-white">3. Automation Movement</div>
            <p className="mt-1">Add Level (Automation) for sidechain pumping or FX Filter Frequency to sweep transitions into hooks.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 7. SAVE / EXPORT MODAL ==================== */
interface SaveExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  genre: string;
  onSaveToGallery: (title: string, genre: string) => void;
  onExportWav: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const SaveExportModal: React.FC<SaveExportModalProps> = ({
  isOpen,
  onClose,
  title: initialTitle,
  genre: initialGenre,
  onSaveToGallery,
  onExportWav,
  onExportJson,
  onImportJson,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [genre, setGenre] = useState(initialGenre);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTitle(initialTitle);
    setGenre(initialGenre);
  }, [initialTitle, initialGenre, isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save and Export Beat"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Save &amp; Export Beat</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Save and Export modal"
            className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Beat Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Emerald 808 Bounce"
              className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Style / Genre
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="e.g. Melodic Trap"
              className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onSaveToGallery(title.trim() || 'Untitled Beat', genre.trim() || 'Custom');
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#00E676] py-2.5 text-sm font-bold text-slate-950 hover:brightness-105 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Beat to Gallery</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportWav}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export WAV</span>
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Import Project JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                onImportJson(f);
                onClose();
              }
              e.target.value = '';
            }}
          />
        </div>
      </div>
    </div>
  );
};
