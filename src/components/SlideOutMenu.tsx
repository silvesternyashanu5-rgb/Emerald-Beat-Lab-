import React from 'react';
import {
  Disc3,
  FolderHeart,
  Home,
  LayoutTemplate,
  Palette,
  Settings,
  Sliders,
  User,
  X,
} from 'lucide-react';
import { MainNavTab, MenuSection, ThemeId } from '../types/daw';
import { PWAInstallButton } from './PWAInstallButton';
import emeraldLogo from '../assets/images/emerald_square_logo_1797840802885.jpg';

interface SlideOutMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeNav: MainNavTab;
  activeMenuSection: MenuSection | null;
  currentTheme: ThemeId;
  galleryCount: number;
  onNavigateTab: (tab: MainNavTab) => void;
  onSelectSection: (section: MenuSection) => void;
}

export const SlideOutMenu: React.FC<SlideOutMenuProps> = ({
  isOpen,
  onClose,
  activeNav,
  activeMenuSection,
  currentTheme,
  galleryCount,
  onNavigateTab,
  onSelectSection,
}) => {
  if (!isOpen) return null;

  const menuItems: Array<{
    id: MenuSection;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    {
      id: 'gallery',
      label: 'Beat Gallery',
      subtitle: 'All saved & made beats',
      icon: <FolderHeart className="w-4 h-4" />,
      meta: `${galleryCount}`,
    },
    {
      id: 'theme',
      label: 'Themes & Look',
      subtitle: 'Mint, Ivory, Obsidian, Jade',
      icon: <Palette className="w-4 h-4" />,
      meta: currentTheme.split('-')[0],
    },
    {
      id: 'packs',
      label: 'Sound Packs & 808s',
      subtitle: 'Audition kicks, snares, flutes',
      icon: <Disc3 className="w-4 h-4" />,
    },
    {
      id: 'templates',
      label: 'Beat Templates',
      subtitle: 'BPM & genre starting points',
      icon: <LayoutTemplate className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Studio Settings',
      subtitle: 'Metronome, grid & audio defaults',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-80 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-emerald-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto">
        <div className="p-5 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <img
                src={emeraldLogo}
                alt="Emerald Beat Lab logo"
                className="h-9 w-9 rounded-[4px] object-cover shrink-0 shadow-xs border border-emerald-500/30"
              />
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Emerald Beat Lab
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Workspace Menu</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close slide-out menu"
              className="h-9 w-9 flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Workspaces */}
          <div className="space-y-1.5">
            <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Main Sections
            </div>
            <button
              type="button"
              onClick={() => {
                onNavigateTab('home');
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeNav === 'home' && !activeMenuSection
                  ? 'bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigateTab('studio');
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeNav === 'studio' && !activeMenuSection
                  ? 'bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Studio DAW</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigateTab('user');
                onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeNav === 'user' && !activeMenuSection
                  ? 'bg-[#E8FFF3] dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <User className="w-4 h-4" />
              <span>User Profile</span>
            </button>
          </div>

          {/* Drawer Sections: Theme, Gallery, Packs, Templates, Settings */}
          <div className="space-y-1.5">
            <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Library &amp; Tools
            </div>
            {menuItems.map((item) => {
              const selected = activeMenuSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSection(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    selected
                      ? 'bg-[#00E676] text-slate-950'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.label}</div>
                      <div
                        className={`text-[11px] truncate ${
                          selected ? 'text-slate-900/80' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  {item.meta && (
                    <span
                      className={`text-xs font-mono-num font-bold capitalize shrink-0 ${
                        selected ? 'text-slate-950' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-emerald-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
          <PWAInstallButton showAlwaysInSettings />
          <div>Emerald Beat Lab · Offline Web Audio Workstation</div>
        </div>
      </aside>
    </div>
  );
};
