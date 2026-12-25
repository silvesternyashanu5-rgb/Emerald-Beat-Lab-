import React, { useState } from 'react';
import { Check, FolderHeart, MoreVertical, Sliders, User } from 'lucide-react';
import { MenuSection, UserProfile } from '../types/daw';
import { FullscreenButton } from './FullscreenButton';

interface UserViewProps {
  profile: UserProfile;
  savedBeatsCount: number;
  activeTrackCount: number;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenMenu: () => void;
  onEnterStudio: () => void;
  onOpenSection: (section: MenuSection) => void;
  onNotify: (msg: string) => void;
}

export const UserView: React.FC<UserViewProps> = ({
  profile,
  savedBeatsCount,
  activeTrackCount,
  onUpdateProfile,
  onOpenMenu,
  onEnterStudio,
  onOpenSection,
  onNotify,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [role, setRole] = useState(profile.role);
  const [favoriteGenre, setFavoriteGenre] = useState(profile.favoriteGenre);
  const [bio, setBio] = useState(profile.bio);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      displayName: displayName.trim() || 'Producer',
      handle: handle.trim() || '@emeraldproducer',
      role: role.trim() || 'Beat Maker',
      favoriteGenre: favoriteGenre.trim() || 'Melodic Trap',
      bio: bio.trim(),
    });
    onNotify('Producer profile saved.');
  };

  return (
    <div className="min-h-screen pb-20 sm:pb-24 bg-[#F5FDF8] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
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
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
            Producer Profile
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <FullscreenButton onNotify={onNotify} />
          <button
            type="button"
            onClick={onEnterStudio}
            className="h-9 px-3.5 rounded-xl bg-[#00E676] text-slate-950 text-xs font-bold hover:brightness-105 flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Studio</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Producer Header Card */}
        <section className="rounded-3xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-[#00E676] text-slate-950 flex items-center justify-center shrink-0">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {profile.displayName}
              </h1>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                <span>{profile.handle}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.role}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.favoriteGenre}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-num">
            <button
              type="button"
              onClick={() => onOpenSection('gallery')}
              className="rounded-2xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800 px-4 py-2.5 text-left hover:border-emerald-400 cursor-pointer"
            >
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">{savedBeatsCount}</div>
              <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <FolderHeart className="w-3 h-3 text-emerald-600" />
                <span>Saved Beats</span>
              </div>
            </button>
            <div className="rounded-2xl border border-emerald-200 dark:border-slate-800 bg-[#F7FDF9] dark:bg-slate-800 px-4 py-2.5">
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">{activeTrackCount}</div>
              <div className="text-slate-500 dark:text-slate-400">Active Layers</div>
            </div>
          </div>
        </section>

        {/* Editable Profile Details */}
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Edit Producer Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Producer Name
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Handle
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Role
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>

            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Signature Style
              <input
                type="text"
                value={favoriteGenre}
                onChange={(e) => setFavoriteGenre(e.target.value)}
                className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Studio Bio
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#00E676] text-slate-950 text-xs font-extrabold hover:brightness-105 flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
