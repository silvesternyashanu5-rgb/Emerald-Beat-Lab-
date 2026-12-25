import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenButtonProps {
  onNotify?: (msg: string) => void;
  compact?: boolean;
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({ onNotify, compact = false }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const toggleFullscreen = async () => {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      webkitFullscreenElement?: Element | null;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (root.requestFullscreen) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        } else {
          onNotify?.('Fullscreen is not supported in this browser view.');
        }
      }
    } catch {
      onNotify?.('Fullscreen is restricted by the preview frame. Open the app URL in a browser tab for full screen.');
    }
  };

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
      title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
      className={`${
        compact ? 'h-9 px-2.5' : 'h-9 px-3'
      } rounded-xl border border-emerald-200 dark:border-slate-700 bg-[#F7FDF9] dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-100 dark:hover:bg-slate-700 flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0`}
    >
      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      <span className="hidden sm:inline">{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
    </button>
  );
};
