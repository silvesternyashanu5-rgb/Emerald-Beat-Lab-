import React, { useState } from 'react';
import {
  ArrowRight,
  Disc3,
  FolderHeart,
  Layers,
  MoreVertical,
  Palette,
  Play,
  Plus,
  Sliders,
  Volume2,
} from 'lucide-react';
import { BeatProject, MasterParams, MenuSection, TrackType } from '../types/daw';
import { SOUND_CATALOG } from '../data/soundCatalog';
import { audioEngine } from '../audio/BeatAudioEngine';
import { FullscreenButton } from './FullscreenButton';
import { PWAInstallButton } from './PWAInstallButton';
import { InstallAppSection } from './InstallAppSection';
import emeraldLogo from '../assets/images/emerald_square_logo_1797840802885.jpg';

interface HomeViewProps {
  currentBeatTitle: string;
  trackCount: number;
  bpm: number;
  master: MasterParams;
  galleryBeats: BeatProject[];
  onOpenMenu: () => void;
  onEnterStudio: () => void;
  onStartFreshBeat: () => void;
  onLoadGalleryBeat: (beat: BeatProject) => void;
  onOpenMenuSection: (section: MenuSection) => void;
  onNotify: (msg: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  currentBeatTitle,
  trackCount,
  bpm,
  master,
  galleryBeats,
  onOpenMenu,
  onEnterStudio,
  onStartFreshBeat,
  onLoadGalleryBeat,
  onOpenMenuSection,
  onNotify,
}) => {
  const [auditioning, setAuditioning] = useState<TrackType | null>(null);

  const featuredSounds = SOUND_CATALOG.slice(0, 6);

  const handlePlaySound = (type: TrackType) => {
    setAuditioning(type);
    audioEngine.previewSoundType(type, master, bpm);
    window.setTimeout(() => {
      setAuditioning((curr) => (curr === type ? null : curr));
    }, 350);
  };

  return (
    <div className="min-h-screen pb-20 sm:pb-24 bg-[#F5FDF8] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar with 3-Dots Menu in Top-Left Corner */}
      <header className="md:sticky md:top-0 z-20 h-14 border-b border-emerald-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={emeraldLogo}
              alt="Emerald Beat Lab logo"
              className="h-9 w-9 rounded-[4px] object-cover shrink-0 shadow-xs border border-emerald-500/30"
            />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              Emerald Beat Lab
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          <FullscreenButton onNotify={onNotify} />
          <button
            type="button"
            onClick={onEnterStudio}
            className="h-9 px-3.5 sm:px-4 rounded-xl bg-[#00E676] text-slate-950 text-xs sm:text-sm font-bold hover:brightness-105 transition cursor-pointer whitespace-nowrap"
          >
            Open Studio
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Hero Workspace Launcher */}
        <section className="rounded-3xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Web Audio Beat Workstation · Landscape Studio
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
              Build clean 808 rhythms, melodies, and full arrangements.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Start on a clear multi-track timeline, preview kicks and instruments inside Add Track, shape levels with automation, and save finished beats to your Gallery.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onEnterStudio}
                className="px-5 py-3 rounded-xl bg-[#00E676] text-slate-950 text-sm font-extrabold hover:brightness-105 flex items-center gap-2 transition cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                <span>Enter Studio ({trackCount} {trackCount === 1 ? 'layer' : 'layers'})</span>
              </button>
              <button
                type="button"
                onClick={onStartFreshBeat}
                className="px-4 py-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Clear Beat</span>
              </button>
            </div>
          </div>

          <div className="lg:w-80 rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800/70 p-4 space-y-3 shrink-0">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Current Session
            </div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white truncate">
              {currentBeatTitle}
            </div>
            <div className="flex items-center gap-3 text-xs font-mono-num text-slate-600 dark:text-slate-300">
              <span>{bpm} BPM</span>
              <span aria-hidden="true">·</span>
              <span>{trackCount} Active Tracks</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenMenuSection('gallery')}
                className="px-3 py-2 rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderHeart className="w-3.5 h-3.5 text-emerald-600" />
                <span>Gallery ({galleryBeats.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenMenuSection('theme')}
                className="px-3 py-2 rounded-xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-emerald-600" />
                <span>Themes</span>
              </button>
            </div>
          </div>
        </section>

        {/* Dedicated Install App & Full-Screen Offline Section */}
        <InstallAppSection onNotify={onNotify} />

        {/* Quick Beat Sound Audition Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Beat Types &amp; Sound Kit
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Preview kicks, snares, hi-hats, and 808s directly or browse all {SOUND_CATALOG.length} layers in Sound Packs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMenuSection('packs')}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>All Sounds</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuredSounds.map((sound) => {
              const isPlaying = auditioning === sound.type;
              return (
                <div
                  key={sound.type}
                  className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: sound.badgeColor }}
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {sound.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {sound.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlaySound(sound.type)}
                    aria-label={`Audition ${sound.title}`}
                    className={`h-10 w-10 shrink-0 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                      isPlaying
                        ? 'border-[#00E676] bg-[#00E676] text-slate-950'
                        : 'border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isPlaying ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gallery Beats Quick Access */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Saved Beats in Gallery
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Open any made beat in the Studio or keep your Studio timeline clear.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMenuSection('gallery')}
              className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Open Gallery</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {galleryBeats.slice(0, 3).map((beat) => (
              <div
                key={beat.id}
                className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {beat.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono-num">
                    <span>{beat.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span>{beat.bpm} BPM</span>
                    <span aria-hidden="true">·</span>
                    <span>{beat.tracks.length} layers</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadGalleryBeat(beat)}
                  className="w-full py-2 px-3 rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-xs font-bold text-emerald-950 dark:text-emerald-200 hover:bg-[#00E676] hover:text-slate-950 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Load in Studio</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
