import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FolderHeart,
  Layers,
  MoreVertical,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Sliders,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  BeatProject,
  MasterParams,
  MenuSection,
  ThemeId,
  TrackCategory,
  TrackType,
  UserProfile,
} from '../types/daw';
import { SOUND_CATALOG, THEME_OPTIONS } from '../data/soundCatalog';
import { audioEngine } from '../audio/BeatAudioEngine';
import { getStepDurationSec, getStepSwingOffsetSec } from '../utils/dawLogic';
import { FullscreenButton } from './FullscreenButton';
import { PWAInstallButton } from './PWAInstallButton';

interface MenuSectionsViewProps {
  section: MenuSection;
  themeId: ThemeId;
  galleryBeats: BeatProject[];
  profile: UserProfile;
  master: MasterParams;
  bpm: number;
  onOpenMenu: () => void;
  onBackToStudio: () => void;
  onChangeTheme: (id: ThemeId) => void;
  onLoadBeat: (beat: BeatProject) => void;
  onDeleteGalleryBeat: (id: string) => void;
  onAddSoundToStudio: (type: TrackType) => void;
  onApplyTemplate: (template: { title: string; genre: string; bpm: number; types: TrackType[] }) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onNotify: (msg: string) => void;
}

const TEMPLATES: Array<{ title: string; genre: string; bpm: number; description: string; types: TrackType[] }> = [
  {
    title: 'Trap 808 & Bell Starter',
    genre: 'Melodic Trap',
    bpm: 138,
    description: 'Punchy 808 Kick, Crisp Snare, Closed Hats, Sub 808, and Dream Bell.',
    types: ['kick808', 'snare', 'chat', 'sub808', 'bell'],
  },
  {
    title: 'Flute & Picked Bass Bounce',
    genre: 'Emerald Bounce',
    bpm: 122,
    description: '808 Kick & Perc, Flute Diminuendo, Picked Bass, Lush Strings, and Sidechain Level.',
    types: ['kick808', 'flute', 'pickedBass', 'strings', 'autoLevel'],
  },
  {
    title: 'Amapiano Log Drum Starter',
    genre: 'Amapiano',
    bpm: 113,
    description: 'Punchy Kick, Afro Log / 808 Tom, Crisp Shaker, Sub 808, and Warm E-Piano.',
    types: ['kick', 'tom808', 'shaker', 'sub808', 'epiano'],
  },
  {
    title: 'Midnight Drill & Reese Starter',
    genre: 'UK / NY Drill',
    bpm: 142,
    description: '808 Kick, Trap Snare, Hi-Hats, Dark Reese Bass, Dream Bell, and Brass Stab.',
    types: ['kick808', 'snare', 'chat', 'reeseBass', 'bell', 'brassHit'],
  },
  {
    title: 'Phonk Cowbell & 808 Drive',
    genre: 'Memphis Phonk',
    bpm: 130,
    description: '808 Kick & Perc, Crisp Clap, 808 Cowbell, Sub 808, and Melody Lead.',
    types: ['kick808', 'clap', 'cowbell', 'sub808', 'lead'],
  },
  {
    title: 'Afro Perc & Pluck Groove',
    genre: 'Afrobeats',
    bpm: 108,
    description: 'Punchy Kick, Crisp Clap, Bounce Perc, Picked Bass, and Afro Pluck.',
    types: ['kick', 'clap', 'perc', 'pickedBass', 'pluckSynth'],
  },
  {
    title: 'Velvet E-Piano Lo-Fi',
    genre: 'Lo-Fi / R&B',
    bpm: 92,
    description: 'Soft Kick, Snare, Crisp Shaker, Picked Bass, and Warm E-Piano.',
    types: ['kick', 'snare', 'shaker', 'pickedBass', 'epiano'],
  },
  {
    title: 'Clean Drum Skeleton',
    genre: 'Drum Foundation',
    bpm: 126,
    description: 'Kick, Snare, Clap, Closed Hat, and Open Hat ready for your own melody.',
    types: ['kick', 'snare', 'clap', 'chat', 'ohat'],
  },
  {
    title: '90s Boom Bap Vinyl Starter',
    genre: 'Boom Bap Hip-Hop',
    bpm: 90,
    description: 'Acoustic Kick, Crisp Snare, Ride, Upright Bass, Grand Piano, and Vinyl Crackle.',
    types: ['acousticKick', 'acousticSnare', 'ride', 'uprightBass', 'grandPiano', 'vinylCrackle'],
  },
  {
    title: 'Club House 4-on-the-Floor',
    genre: 'House / EDM',
    bpm: 126,
    description: 'Sub Kick, Crisp Clap, Open Hat, FM House Bass, Gospel Organ, and Crash.',
    types: ['subKick', 'clap', 'ohat', 'fmBass', 'organ', 'crash'],
  },
  {
    title: 'Reggaeton Dembow Heat',
    genre: 'Reggaeton / Latin',
    bpm: 96,
    description: 'Punchy Kick, Rimshot, Conga, Bongo, Sub 808, and Nylon Guitar Pluck.',
    types: ['kick', 'rimshot', 'conga', 'bongo', 'sub808', 'guitarPluck'],
  },
  {
    title: 'Festival Supersaw Drop',
    genre: 'EDM / Future Bass',
    bpm: 128,
    description: 'Sub Kick, Clap, Crash, Supersaw Chords, Synth Bass, and Air Sweep.',
    types: ['subKick', 'clap', 'crash', 'supersaw', 'synthBass', 'airSweep'],
  },
  {
    title: 'Neon Synthwave Drive',
    genre: 'Synthwave / 80s',
    bpm: 116,
    description: 'Acoustic Kick, Acoustic Snare, Tambourine, Synth Bass, Floating Pad, and Lead.',
    types: ['acousticKick', 'acousticSnare', 'tambourine', 'synthBass', 'pad', 'lead'],
  },
  {
    title: 'Acid Techno Warehouse',
    genre: 'Acid Techno',
    bpm: 134,
    description: 'Sub Kick, Closed Hat, Ride, Squelchy Acid Bass, Woodblock, and Sub Drop.',
    types: ['subKick', 'chat', 'ride', 'acidBass', 'woodblock', 'subDrop'],
  },
  {
    title: 'Funk Slap & Brass Pocket',
    genre: 'Funk / Groove',
    bpm: 110,
    description: 'Acoustic Kick, Rimshot, Tambourine, Slap Bass, Brass Stab, and Organ.',
    types: ['acousticKick', 'rimshot', 'tambourine', 'slapBass', 'brassHit', 'organ'],
  },
  {
    title: 'Heavy Dubstep Wobble',
    genre: 'Dubstep / Bass',
    bpm: 140,
    description: 'Drill Kick, Trap Snare, Crash, Wobble Bass, Sub Drop, and Vocal Chop.',
    types: ['drillKick', 'snare', 'crash', 'wobbleBass', 'subDrop', 'voxChop'],
  },
  {
    title: 'Violin & Piano Score Starter',
    genre: 'Classical / Cinematic',
    bpm: 84,
    description: 'Solo Violin, Deep Cello, Upright Felt Piano, Pizzicato Strings, and Timpani.',
    types: ['violin', 'cello', 'uprightPiano', 'pizzicato', 'timpani'],
  },
  {
    title: 'Live Drum Kit & Keyboard Band',
    genre: 'Rock / Live Band',
    bpm: 118,
    description: 'Full Drum Kit, Mid Tom, Splash Cymbal, Picked Bass, and Classic Keyboard.',
    types: ['drumKit', 'tomMid', 'splashCymbal', 'pickedBass', 'classicKeyboard'],
  },
  {
    title: 'Jazz Brass & Vibraphone',
    genre: 'Jazz / Big Band',
    bpm: 112,
    description: 'Ride Cymbal, Upright Bass, Bright Trumpet, Warm Trombone, and Jazz Vibraphone.',
    types: ['ride', 'uprightBass', 'trumpet', 'trombone', 'vibraphone'],
  },
  {
    title: 'Sitar & Tabla World Trap',
    genre: 'World Trap',
    bpm: 136,
    description: 'UK Drill Kick, Indian Tabla, Distorted Rage 808, Exotic Sitar, and Music Box.',
    types: ['drillKick', 'tabla', 'bass808Dist', 'sitar', 'musicBox'],
  },
];

export const MenuSectionsView: React.FC<MenuSectionsViewProps> = ({
  section,
  themeId,
  galleryBeats,
  profile,
  master,
  bpm,
  onOpenMenu,
  onBackToStudio,
  onChangeTheme,
  onLoadBeat,
  onDeleteGalleryBeat,
  onAddSoundToStudio,
  onApplyTemplate,
  onUpdateProfile,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [packCategory, setPackCategory] = useState<'All' | TrackCategory>('All');
  const [playingBeatId, setPlayingBeatId] = useState<string | null>(null);
  const [auditioningType, setAuditioningType] = useState<TrackType | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const stopPreview = () => {
    if (previewTimerRef.current !== null) {
      window.clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setPlayingBeatId(null);
  };

  useEffect(() => {
    return () => stopPreview();
  }, [section]);

  const togglePlayGalleryBeat = (beat: BeatProject) => {
    if (playingBeatId === beat.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const ctx = audioEngine.ensureContext(beat.master, beat.bpm);
    audioEngine.syncMasterParams(beat.master, beat.bpm);
    setPlayingBeatId(beat.id);

    let step = 0;
    let nextTime = ctx.currentTime + 0.04;
    const stepDur = getStepDurationSec(beat.bpm);

    previewTimerRef.current = window.setInterval(() => {
      const now = audioEngine.getCurrentTime();
      while (nextTime < now + 0.1) {
        const hitTime = nextTime + getStepSwingOffsetSec(step, beat.bpm, beat.swing);
        beat.tracks.forEach((trk) => {
          if (trk.clipKind === 'auto' || trk.muted) return;
          const cell = trk.steps[step % trk.steps.length];
          if (cell && cell.active) {
            audioEngine.triggerStep(trk, cell, hitTime, stepDur);
          }
        });
        nextTime += stepDur;
        step = (step + 1) % beat.stepCount;
      }
    }, 25);
  };

  const handleDownloadWav = async (beat: BeatProject) => {
    try {
      onNotify(`Rendering "${beat.title}" to WAV...`);
      const blob = await audioEngine.renderWavBlob(
        beat.tracks,
        beat.bpm,
        beat.swing,
        beat.stepCount,
        beat.master
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${beat.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify(`Exported "${beat.title}.wav".`);
    } catch {
      onNotify('WAV export failed.');
    }
  };

  const sectionTitles: Record<MenuSection, string> = {
    theme: 'Themes & Visual Style',
    gallery: 'Beat Gallery',
    packs: 'Sound Packs & Beat Layers',
    templates: 'Beat Templates',
    settings: 'Studio Audio Settings',
  };

  const filteredGallery = galleryBeats.filter(
    (b) =>
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.genre.toLowerCase().includes(search.toLowerCase())
  );

  const filteredSounds =
    packCategory === 'All'
      ? SOUND_CATALOG
      : SOUND_CATALOG.filter((s) => s.category === packCategory);

  return (
    <div className="min-h-screen pb-20 sm:pb-24 bg-[#F5FDF8] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="md:sticky md:top-0 z-20 h-14 border-b border-emerald-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
            {sectionTitles[section]}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <FullscreenButton onNotify={onNotify} />
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onBackToStudio();
            }}
            className="h-9 px-3.5 rounded-xl bg-[#00E676] text-slate-950 text-xs font-bold hover:brightness-105 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Open Studio</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
        {/* ==================== THEME SECTION ==================== */}
        {section === 'theme' && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Switch between bright daylight studio surfaces and low-glare dark workspaces. Your choice is saved automatically.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {THEME_OPTIONS.map((opt) => {
                const active = opt.id === themeId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-start justify-between gap-4 ${
                      active
                        ? 'border-[#00C853] ring-2 ring-[#00E676]/40 bg-white dark:bg-slate-900'
                        : 'border-emerald-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 hover:border-emerald-400'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="h-12 w-12 rounded-xl border border-slate-300/60 shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: opt.surfacePreview, color: opt.accent }}
                      >
                        <Palette className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {opt.name}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          {opt.description}
                        </p>
                      </div>
                    </div>
                    {active && (
                      <span className="h-6 w-6 rounded-full bg-[#00E676] text-slate-950 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== GALLERY SECTION ==================== */}
        {section === 'gallery' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                All made and saved beats live here. Play a preview, export to WAV, or load any beat into the Studio timeline.
              </p>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search beats..."
                  aria-label="Search gallery beats"
                  className="w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {filteredGallery.length === 0 ? (
              <div className="rounded-2xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
                <FolderHeart className="w-8 h-8 text-emerald-500 mx-auto" />
                <div className="text-sm font-bold text-slate-900 dark:text-white">No beats found</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Create a beat in the Studio and click Save/Export to add it to your Gallery.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredGallery.map((beat) => {
                  const isPlaying = playingBeatId === beat.id;
                  return (
                    <div
                      key={beat.id}
                      className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                            {beat.title}
                          </h3>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 font-mono-num">
                            <span>{beat.genre}</span>
                            <span aria-hidden="true">·</span>
                            <span>{beat.bpm} BPM</span>
                            <span aria-hidden="true">·</span>
                            <span>{beat.tracks.length} tracks</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => togglePlayGalleryBeat(beat)}
                          aria-label={isPlaying ? `Stop ${beat.title}` : `Play ${beat.title}`}
                          className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
                            isPlaying
                              ? 'bg-[#00E676] text-slate-950 glow-active'
                              : 'bg-emerald-50 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                          }`}
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>

                      {/* Layer summary chips as clean unboxed list */}
                      <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {beat.tracks.map((t) => t.name).join(' · ') || 'Empty track setup'}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            stopPreview();
                            onLoadBeat(beat);
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#00E676] text-slate-950 text-xs font-bold hover:brightness-105 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Load in Studio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadWav(beat)}
                          aria-label={`Export ${beat.title} as WAV`}
                          className="h-9 px-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-100 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>WAV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isPlaying) stopPreview();
                            onDeleteGalleryBeat(beat.id);
                          }}
                          aria-label={`Delete ${beat.title}`}
                          className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== SOUND PACKS SECTION ==================== */}
        {section === 'packs' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Drums & 808', 'Bass & Sub', 'Melody & Audio', 'Automation'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPackCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    packCategory === cat
                      ? 'bg-[#00E676] text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSounds.map((item) => {
                const isAud = auditioningType === item.type;
                return (
                  <div
                    key={item.type}
                    className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-sm shrink-0"
                          style={{ backgroundColor: item.badgeColor }}
                        />
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                      </div>
                      <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {item.category}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                        {item.subtitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.category !== 'Automation' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuditioningType(item.type);
                            audioEngine.previewSoundType(item.type, master, bpm);
                            window.setTimeout(() => setAuditioningType(null), 350);
                          }}
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            isAud
                              ? 'border-[#00E676] bg-[#00E676] text-slate-950'
                              : 'border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {isAud ? <Volume2 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                          <span>Play</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAddSoundToStudio(item.type)}
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Studio</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TEMPLATES SECTION ==================== */}
        {section === 'templates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TEMPLATES.map((tpl) => (
              <div
                key={tpl.title}
                className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-num text-emerald-700 dark:text-emerald-400">
                    <span>{tpl.genre}</span>
                    <span>{tpl.bpm} BPM</span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyTemplate(tpl)}
                  className="w-full py-2.5 rounded-xl bg-[#00E676] text-slate-950 text-xs font-bold hover:brightness-105 cursor-pointer"
                >
                  Start Studio with Template
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ==================== SETTINGS SECTION ==================== */}
        {section === 'settings' && (
          <div className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 max-w-xl">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Audio &amp; Workflow Defaults
            </h2>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Default New Project BPM
              <input
                type="number"
                min={55}
                max={200}
                value={profile.defaultBpm}
                onChange={(e) => onUpdateProfile({ defaultBpm: Number(e.target.value) || 122 })}
                className="mt-1 w-32 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm font-mono-num text-slate-900 dark:text-white"
              />
            </label>

            <label className="flex items-center justify-between gap-3 py-2 border-t border-emerald-100 dark:border-slate-800 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Auto-Save Updates to Gallery
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Keep your studio beats synced to local storage automatically.
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.autoSaveGallery}
                onChange={(e) => onUpdateProfile({ autoSaveGallery: e.target.checked })}
                className="h-5 w-5 accent-emerald-500 cursor-pointer"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-emerald-100 dark:border-slate-800">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Offline Mode &amp; App Install
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Audio engine, custom sounds, and saved beats are cached locally on this device.
                </div>
              </div>
              <PWAInstallButton showAlwaysInSettings />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
