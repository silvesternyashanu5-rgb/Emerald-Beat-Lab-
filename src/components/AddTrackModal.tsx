import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Drum,
  Guitar,
  Layers,
  Music2,
  Piano,
  Play,
  Plus,
  Search,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import { SOUND_CATALOG, SoundCatalogItem } from '../data/soundCatalog';
import { MasterParams, TrackCategory, TrackType } from '../types/daw';
import { audioEngine } from '../audio/BeatAudioEngine';

interface AddTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTrack: (type: TrackType, preset: 'groove' | 'empty') => void;
  onCreateCustomInPianoRoll?: () => void;
  master: MasterParams;
  bpm: number;
}

type CategoryFilter = 'All' | TrackCategory;

const CATEGORIES: Array<{ id: CategoryFilter; label: string; shortLabel: string }> = [
  { id: 'All', label: 'All Sounds', shortLabel: 'All' },
  { id: 'Drums & 808', label: 'Drums & 808', shortLabel: 'Drums' },
  { id: 'Bass & Sub', label: 'Bass & Sub', shortLabel: 'Bass' },
  { id: 'Melody & Audio', label: 'Melody & Audio', shortLabel: 'Melody' },
  { id: 'Automation', label: 'Automation', shortLabel: 'Auto' },
];

function AudioWaveformIcon() {
  return (
    <svg
      className="w-4 h-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <path d="M4 12v-2m4 6V8m4 10V6m4 8v-4m4 3v-2" />
    </svg>
  );
}

function CategoryIcon({ iconKey }: { iconKey: SoundCatalogItem['iconKey'] }) {
  switch (iconKey) {
    case 'drum':
      return <Drum className="w-4 h-4" />;
    case 'bass':
      return <Guitar className="w-4 h-4" />;
    case 'keys':
      return <Music2 className="w-4 h-4" />;
    case 'wave':
      return <AudioWaveformIcon />;
    case 'piano':
      return <Piano className="w-4 h-4" />;
    case 'sliders':
      return <Sliders className="w-4 h-4" />;
    case 'sine':
      return <Activity className="w-4 h-4" />;
  }
}

export const AddTrackModal: React.FC<AddTrackModalProps> = ({
  isOpen,
  onClose,
  onAddTrack,
  onCreateCustomInPianoRoll,
  master,
  bpm,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [presetMode, setPresetMode] = useState<'groove' | 'empty'>('groove');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingType, setPlayingType] = useState<TrackType | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: SOUND_CATALOG.length,
      'Drums & 808': 0,
      'Bass & Sub': 0,
      'Melody & Audio': 0,
      Automation: 0,
    };
    for (const item of SOUND_CATALOG) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return SOUND_CATALOG.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        item.subtitle.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [selectedCategory, searchQuery]);

  if (!isOpen) return null;

  const handleAudition = (type: TrackType) => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    setPlayingType(type);
    audioEngine.previewSoundType(type, master, bpm);
    timeoutRef.current = window.setTimeout(() => {
      setPlayingType((curr) => (curr === type ? null : curr));
      timeoutRef.current = null;
    }, 450);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 md:p-4 lg:p-6 [@media(max-height:540px)]:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Add Beat or Instrument Track"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full h-full md:h-[90vh] md:max-w-6xl md:rounded-2xl [@media(max-height:540px)]:h-full [@media(max-height:540px)]:max-w-none [@media(max-height:540px)]:rounded-none flex flex-col border-0 md:border [@media(max-height:540px)]:border-0 border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        {/* Compact Single-Row Top Bar */}
        <header className="shrink-0 h-13 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 border-b border-emerald-100 dark:border-slate-800 bg-[#F4FDF8] dark:bg-slate-900">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-[#00C853] text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
                Add Track Layer
              </h2>
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 font-mono-num">
                {filtered.length} {filtered.length === 1 ? 'sound' : 'sounds'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Segmented Mode Switch */}
            <div
              className="flex items-center rounded-lg border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px] sm:text-xs"
              role="group"
              aria-label="New track pattern mode"
            >
              <button
                type="button"
                onClick={() => setPresetMode('groove')}
                aria-pressed={presetMode === 'groove'}
                title="Add track with a ready-made groove pattern"
                className={`px-2 sm:px-2.5 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  presetMode === 'groove'
                    ? 'bg-[#00E676] text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <span className="lg:hidden">Groove</span>
                <span className="hidden lg:inline">With Groove</span>
              </button>
              <button
                type="button"
                onClick={() => setPresetMode('empty')}
                aria-pressed={presetMode === 'empty'}
                title="Add an empty track layer"
                className={`px-2 sm:px-2.5 py-1 rounded-md font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  presetMode === 'empty'
                    ? 'bg-[#00E676] text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <span className="lg:hidden">Empty</span>
                <span className="hidden lg:inline">Empty Layer</span>
              </button>
            </div>

            {onCreateCustomInPianoRoll && (
              <button
                type="button"
                onClick={onCreateCustomInPianoRoll}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#00E676] text-slate-950 text-[11px] sm:text-xs font-extrabold hover:brightness-105 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                <Piano className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Custom Make</span>
                <span className="sm:hidden">Custom</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Add Track modal"
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body: Left Category Rail (landscape/desktop) + Full-Height Track Grid */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Portrait mobile: slim search + horizontal category strip */}
          <div className="sm:hidden shrink-0 px-3 pt-2.5 pb-2 border-b border-emerald-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 808s, snares, bells..."
                aria-label="Search sounds"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-emerald-200 dark:border-slate-700 bg-[#F9FEFB] dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{cat.shortLabel}</span>
                    <span
                      className={`text-[11px] font-mono-num ${
                        isActive ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Landscape phone / Tablet / Desktop: dedicated left category rail */}
          <aside className="hidden sm:flex sm:w-44 lg:w-56 shrink-0 flex-col border-r border-emerald-100 dark:border-slate-800 bg-[#F8FEFA] dark:bg-slate-900/80 p-2.5 gap-2 overflow-y-auto">
            <div className="relative shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sounds..."
                aria-label="Search sounds"
                className="w-full h-8 pl-8 pr-2 rounded-lg border border-emerald-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <nav aria-label="Sound categories" className="flex flex-col gap-1">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-between gap-2 text-left whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-100/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    <span
                      className={`text-[11px] font-mono-num shrink-0 ${
                        isActive ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Scrollable Track Grid */}
          <main className="flex-1 min-h-0 overflow-y-auto bg-white dark:bg-slate-900 p-2.5 sm:p-3 lg:p-4">
            {filtered.length === 0 ? (
              <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-6 py-8">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  No matching tracks found
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Try another search term or switch back to All Sounds.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-3 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 lg:gap-3">
                {filtered.map((item) => {
                  const isAuditioning = playingType === item.type;
                  const isAutomation = item.category === 'Automation';
                  return (
                    <article
                      key={item.type}
                      className="rounded-xl border border-emerald-200/80 dark:border-slate-800 bg-[#F9FEFB] dark:bg-slate-800/60 p-2.5 sm:p-3 flex flex-col justify-between gap-2 hover:border-emerald-400 dark:hover:border-emerald-600 transition"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className="h-9 w-9 rounded-lg flex items-center justify-center shrink-0 text-white"
                          style={{ backgroundColor: item.badgeColor }}
                          aria-hidden="true"
                        >
                          <CategoryIcon iconKey={item.iconKey} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate leading-tight">
                            {item.title}
                          </h3>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-nowrap truncate">
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              {item.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              {isAutomation ? 'Curve' : `${item.defaultBpm} BPM`}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-1 leading-snug line-clamp-2">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {!isAutomation ? (
                          <button
                            type="button"
                            onClick={() => handleAudition(item.type)}
                            aria-label={`Play ${item.title} preview`}
                            className={`h-8 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 ${
                              isAuditioning
                                ? 'border-[#00E676] bg-[#00E676] text-slate-950'
                                : 'border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isAuditioning ? (
                              <Volume2 className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-current" />
                            )}
                            <span>{isAuditioning ? 'Playing' : 'Play'}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 px-1 shrink-0">
                            Timeline Lane
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onAddTrack(item.type, presetMode)}
                          className="flex-1 h-8 px-3 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-bold hover:bg-emerald-600 dark:hover:bg-emerald-400 transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span>Add Track</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
