import React from 'react';
import { Home, Sliders, User } from 'lucide-react';
import { MainNavTab } from '../types/daw';

interface BottomNavProps {
  activeTab: MainNavTab;
  onSelectTab: (tab: MainNavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary sections"
      className="fixed bottom-0 left-0 right-0 z-30 h-13 sm:h-16 border-t border-emerald-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 sm:px-10"
    >
      <div className="mx-auto max-w-4xl h-full grid grid-cols-3 items-center">
        {/* Bottom Left: Home */}
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`min-w-[68px] min-h-[44px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
              activeTab === 'home'
                ? 'text-emerald-700 dark:text-[#00E676] bg-[#E8FFF3] dark:bg-emerald-950/60'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-bold">Home</span>
          </button>
        </div>

        {/* Middle: Studio */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onSelectTab('studio')}
            className="min-w-[104px] min-h-[44px] px-5 py-1.5 rounded-2xl bg-[#00E676] text-slate-950 shadow-sm hover:brightness-105 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
            <span className="text-xs sm:text-sm font-extrabold">Studio</span>
          </button>
        </div>

        {/* Bottom Right: User */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSelectTab('user')}
            className={`min-w-[68px] min-h-[44px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
              activeTab === 'user'
                ? 'text-emerald-700 dark:text-[#00E676] bg-[#E8FFF3] dark:bg-emerald-950/60'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px] font-bold">User</span>
          </button>
        </div>
      </div>
    </nav>
  );
};
