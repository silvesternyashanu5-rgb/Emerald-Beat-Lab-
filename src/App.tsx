import React, { useEffect, useState } from 'react';
import {
  BeatProject,
  MainNavTab,
  MasterParams,
  MenuSection,
  ScaleType,
  ThemeId,
  Track,
  TrackType,
  UserProfile,
} from './types/daw';
import { buildGalleryPresets, THEME_OPTIONS } from './data/soundCatalog';
import {
  createTrack,
  DEFAULT_MASTER,
  DEFAULT_TOTAL_BARS,
  resizeTrackSteps,
  validateBeatProject,
} from './utils/dawLogic';
import { HomeView } from './components/HomeView';
import { StudioView } from './components/StudioView';
import { UserView } from './components/UserView';
import { BottomNav } from './components/BottomNav';
import { SlideOutMenu } from './components/SlideOutMenu';
import { MenuSectionsView } from './components/MenuSectionsView';
import { OfflineIndicator } from './components/PWAInstallButton';

const STORAGE_KEYS = {
  gallery: 'ebl_gallery_v1',
  gallerySeed: 'ebl_gallery_seed_v4',
  theme: 'ebl_theme_v1',
  profile: 'ebl_profile_v1',
  session: 'ebl_session_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Studio Producer',
  handle: '@emeraldbeats',
  role: 'Beat Maker & Sound Designer',
  bio: 'Crafting 808 rhythms, melodic hooks, and crisp mixes in Emerald Beat Lab.',
  favoriteGenre: 'Melodic Trap',
  defaultBpm: 122,
  countInMetronome: false,
  autoSaveGallery: true,
};

function loadInitialGallery(): BeatProject[] {
  const builtins = buildGalleryPresets();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.gallery);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const seeded = localStorage.getItem(STORAGE_KEYS.gallerySeed);
        if (!seeded) {
          const existingIds = new Set(parsed.map((b: BeatProject) => b.id));
          const additions = builtins.filter((b) => !existingIds.has(b.id));
          localStorage.setItem(STORAGE_KEYS.gallerySeed, '1');
          return [...parsed, ...additions];
        }
        return parsed;
      }
    }
    localStorage.setItem(STORAGE_KEYS.gallerySeed, '1');
  } catch {
    // ignore storage read errors
  }
  return builtins;
}

function loadInitialTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme) as ThemeId | null;
    if (raw && THEME_OPTIONS.some((t) => t.id === raw)) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'emerald-mint';
}

function loadInitialProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.profile);
    if (raw) {
      return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_PROFILE;
}

function createClearProject(bpm = 122): BeatProject {
  return {
    id: `session_${Date.now().toString(36)}`,
    title: 'Untitled Beat',
    genre: 'Custom',
    bpm,
    swing: 16,
    stepCount: 32,
    totalBars: DEFAULT_TOTAL_BARS,
    scaleRoot: 9,
    scaleType: 'minor',
    master: { ...DEFAULT_MASTER },
    tracks: [],
    updatedAt: new Date().toISOString(),
  };
}

function loadInitialSession(): BeatProject {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session);
    if (raw) {
      const validated = validateBeatProject(JSON.parse(raw));
      if (validated) return validated;
    }
  } catch {
    // ignore
  }
  return createClearProject(122);
}

export default function App() {
  const [activeNav, setActiveNav] = useState<MainNavTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' || params.get('tab') === 'studio') {
        return 'studio';
      }
    }
    return 'home';
  });
  const [activeMenuSection, setActiveMenuSection] = useState<MenuSection | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [themeId, setThemeId] = useState<ThemeId>(loadInitialTheme);
  const [profile, setProfile] = useState<UserProfile>(loadInitialProfile);
  const [galleryBeats, setGalleryBeats] = useState<BeatProject[]>(loadInitialGallery);
  const [project, setProject] = useState<BeatProject>(loadInitialSession);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Apply dark mode class when theme changes
  useEffect(() => {
    const themeObj = THEME_OPTIONS.find((t) => t.id === themeId) || THEME_OPTIONS[0];
    document.documentElement.classList.toggle('dark', themeObj.isDark);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(galleryBeats));
    } catch {
      // ignore
    }
  }, [galleryBeats]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(project));
    } catch {
      // ignore
    }
  }, [project]);

  const notify = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const handleSelectNav = (tab: MainNavTab) => {
    setActiveMenuSection(null);
    setActiveNav(tab);
  };

  const handleSelectMenuSection = (section: MenuSection) => {
    setActiveMenuSection(section);
  };

  const handleAddTrack = (type: TrackType, preset: 'groove' | 'empty' = 'groove') => {
    setProject((prev) => {
      const sameCount = prev.tracks.filter((t) => t.type === type).length;
      const newTrack = createTrack(type, {
        stepCount: prev.stepCount,
        totalBars: prev.totalBars,
        preset,
      });
      if (sameCount > 0) {
        newTrack.name = `${newTrack.name} ${sameCount + 1}`;
      }
      return {
        ...prev,
        tracks: [...prev.tracks, newTrack],
        updatedAt: new Date().toISOString(),
      };
    });
    notify('Track layer added to Studio.');
  };

  const handleCreateCustomTrack = (type: TrackType = 'customBeat', startBar = 0): string => {
    const sameCount = project.tracks.filter((t) => t.type === type).length;
    const newTrack = createTrack(type, {
      stepCount: project.stepCount,
      totalBars: project.totalBars,
      preset: 'empty',
      activateSpan: { startBar, lengthBars: 8 },
    });
    if (sameCount > 0) {
      newTrack.name = `${newTrack.name} ${sameCount + 1}`;
    }
    setProject((prev) => ({
      ...prev,
      tracks: [...prev.tracks, newTrack],
      updatedAt: new Date().toISOString(),
    }));
    notify('Custom track added — build your sound & notes in Piano Roll.');
    return newTrack.id;
  };

  const handleUpdateTrack = (id: string, patch: Partial<Track>) => {
    setProject((prev) => ({
      ...prev,
      tracks: prev.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDuplicateTrack = (id: string) => {
    setProject((prev) => {
      const idx = prev.tracks.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const src = prev.tracks[idx];
      const copy: Track = {
        ...JSON.parse(JSON.stringify(src)),
        id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${src.name} Copy`,
        solo: false,
      };
      const next = [...prev.tracks];
      next.splice(idx + 1, 0, copy);
      return { ...prev, tracks: next, updatedAt: new Date().toISOString() };
    });
    notify('Layer duplicated.');
  };

  const handleDeleteTrack = (id: string) => {
    setProject((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((t) => t.id !== id),
      updatedAt: new Date().toISOString(),
    }));
    notify('Layer removed.');
  };

  const handleClearTracks = () => {
    setProject((prev) => ({
      ...prev,
      tracks: [],
      title: 'Untitled Beat',
      updatedAt: new Date().toISOString(),
    }));
    notify('Studio timeline cleared.');
  };

  const handleStartFreshBeat = () => {
    setProject(createClearProject(profile.defaultBpm));
    setActiveMenuSection(null);
    setActiveNav('studio');
    notify('Started a clear Studio timeline.');
  };

  const handleSetStepCount = (count: 16 | 32) => {
    setProject((prev) => ({
      ...prev,
      stepCount: count,
      tracks: prev.tracks.map((t) => resizeTrackSteps(t, count)),
    }));
  };

  const handleSaveToGallery = (title: string, genre: string) => {
    const savedBeat: BeatProject = {
      ...JSON.parse(JSON.stringify(project)),
      id: `beat_${Date.now().toString(36)}`,
      title,
      genre,
      updatedAt: new Date().toISOString(),
      author: profile.displayName,
    };
    setProject((prev) => ({ ...prev, title, genre }));
    setGalleryBeats((prev) => [savedBeat, ...prev]);
    notify(`Saved "${title}" to Gallery.`);
  };

  const handleLoadBeat = (beat: BeatProject) => {
    const cloned: BeatProject = JSON.parse(JSON.stringify(beat));
    setProject(cloned);
    setActiveMenuSection(null);
    setActiveNav('studio');
    notify(`Loaded "${beat.title}" in Studio.`);
  };

  const handleImportProjectFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const raw = JSON.parse(String(ev.target?.result || ''));
        const validated = validateBeatProject(raw);
        if (!validated) {
          notify('Invalid beat JSON file.');
          return;
        }
        setProject(validated);
        notify(`Imported "${validated.title}".`);
      } catch {
        notify('Could not read JSON project file.');
      }
    };
    reader.readAsText(file);
  };

  const handleApplyTemplate = (tpl: { title: string; genre: string; bpm: number; types: TrackType[] }) => {
    const tracks = tpl.types.map((t) =>
      createTrack(t, { stepCount: 32, totalBars: DEFAULT_TOTAL_BARS, preset: 'groove' })
    );
    setProject({
      id: `beat_${Date.now().toString(36)}`,
      title: tpl.title,
      genre: tpl.genre,
      bpm: tpl.bpm,
      swing: 16,
      stepCount: 32,
      totalBars: DEFAULT_TOTAL_BARS,
      scaleRoot: 9,
      scaleType: 'minor',
      master: { ...DEFAULT_MASTER },
      tracks,
      updatedAt: new Date().toISOString(),
    });
    setActiveMenuSection(null);
    setActiveNav('studio');
    notify(`Loaded template "${tpl.title}".`);
  };

  const showStudioFullScreen = activeNav === 'studio' && activeMenuSection === null;

  return (
    <div className={themeId === 'warm-studio' ? 'bg-white' : ''}>
      {/* Active View */}
      {activeMenuSection !== null ? (
        <MenuSectionsView
          section={activeMenuSection}
          themeId={themeId}
          galleryBeats={galleryBeats}
          profile={profile}
          master={project.master}
          bpm={project.bpm}
          onOpenMenu={() => setMenuOpen(true)}
          onBackToStudio={() => {
            setActiveMenuSection(null);
            setActiveNav('studio');
          }}
          onChangeTheme={(id) => {
            setThemeId(id);
            notify('Theme updated.');
          }}
          onLoadBeat={handleLoadBeat}
          onDeleteGalleryBeat={(id) => {
            setGalleryBeats((prev) => prev.filter((b) => b.id !== id));
            notify('Removed beat from Gallery.');
          }}
          onAddSoundToStudio={(type) => {
            handleAddTrack(type, 'groove');
            setActiveMenuSection(null);
            setActiveNav('studio');
          }}
          onApplyTemplate={handleApplyTemplate}
          onUpdateProfile={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
          onNotify={notify}
        />
      ) : showStudioFullScreen ? (
        <StudioView
          title={project.title}
          genre={project.genre}
          bpm={project.bpm}
          swing={project.swing}
          stepCount={project.stepCount}
          totalBars={project.totalBars}
          scaleRoot={project.scaleRoot}
          scaleType={project.scaleType}
          master={project.master}
          tracks={project.tracks}
          onOpenMenu={() => setMenuOpen(true)}
          onExitStudio={() => setActiveNav('home')}
          onSetBpm={(bpm) => setProject((p) => ({ ...p, bpm }))}
          onSetSwing={(swing) => setProject((p) => ({ ...p, swing }))}
          onSetStepCount={handleSetStepCount}
          onChangeScale={(scaleRoot, scaleType: ScaleType) =>
            setProject((p) => ({ ...p, scaleRoot, scaleType }))
          }
          onUpdateMaster={(patch: Partial<MasterParams>) =>
            setProject((p) => ({ ...p, master: { ...p.master, ...patch } }))
          }
          onAddTrack={handleAddTrack}
          onCreateCustomTrack={handleCreateCustomTrack}
          onUpdateTrack={handleUpdateTrack}
          onDuplicateTrack={handleDuplicateTrack}
          onDeleteTrack={handleDeleteTrack}
          onClearAllTracks={handleClearTracks}
          onSaveToGallery={handleSaveToGallery}
          onImportProjectFile={handleImportProjectFile}
          onNotify={notify}
        />
      ) : activeNav === 'home' ? (
        <HomeView
          currentBeatTitle={project.title}
          trackCount={project.tracks.length}
          bpm={project.bpm}
          master={project.master}
          galleryBeats={galleryBeats}
          onOpenMenu={() => setMenuOpen(true)}
          onEnterStudio={() => setActiveNav('studio')}
          onStartFreshBeat={handleStartFreshBeat}
          onLoadGalleryBeat={handleLoadBeat}
          onOpenMenuSection={handleSelectMenuSection}
          onNotify={notify}
        />
      ) : (
        <UserView
          profile={profile}
          savedBeatsCount={galleryBeats.length}
          activeTrackCount={project.tracks.length}
          onUpdateProfile={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
          onOpenMenu={() => setMenuOpen(true)}
          onEnterStudio={() => setActiveNav('studio')}
          onOpenSection={handleSelectMenuSection}
          onNotify={notify}
        />
      )}

      {/* Bottom Navigation (Home bottom-left, Studio middle, User bottom-right) */}
      {!showStudioFullScreen && (
        <BottomNav
          activeTab={activeMenuSection ? 'home' : activeNav}
          onSelectTab={handleSelectNav}
        />
      )}

      {/* Top-Left 3-Dots Slide-Out Drawer */}
      <SlideOutMenu
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeNav={activeNav}
        activeMenuSection={activeMenuSection}
        currentTheme={themeId}
        galleryCount={galleryBeats.length}
        onNavigateTab={handleSelectNav}
        onSelectSection={handleSelectMenuSection}
      />

      {/* Non-intrusive Offline Mode indicator (only visible when offline) */}
      <OfflineIndicator />

      {/* Non-blocking Toast Feedback */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 pointer-events-none rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white/95 dark:bg-slate-900/95 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white shadow-lg whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
