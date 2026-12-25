import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  WifiOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import emeraldLogo from '../assets/images/emerald_square_logo_1797840802885.jpg';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { FullscreenButton } from './FullscreenButton';

interface InstallAppSectionProps {
  onNotify: (msg: string) => void;
}

type GuideTab = 'android' | 'ios' | 'desktop';

export const InstallAppSection: React.FC<InstallAppSectionProps> = ({ onNotify }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isOfflineReady, install } =
    usePWAInstall();
  const [showSteps, setShowSteps] = useState(false);
  const [activeTab, setActiveTab] = useState<GuideTab>(() => {
    if (isIOS) return 'ios';
    if (isAndroid) return 'android';
    return 'android';
  });

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onNotify('Emerald Beat Lab installed! Launch it from your home screen in full screen.');
      }
      return;
    }
    setActiveTab(isIOS ? 'ios' : isAndroid ? 'android' : 'desktop');
    setShowSteps((prev) => !prev);
  };

  return (
    <section
      id="install-app"
      data-testid="install-app-section"
      className="rounded-3xl border border-emerald-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <img
            src={emeraldLogo}
            alt="Emerald Beat Lab app icon"
            className="h-14 w-14 rounded-xl object-cover shrink-0 border border-emerald-500/30 shadow-xs"
          />
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              Install Emerald Beat Lab
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Add the studio to your phone or computer to open in true full screen without a browser bar and keep making beats 100% offline.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5" />
                {isOfflineReady ? 'Offline cache active' : 'Full offline audio & beats'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5" />
                Full-screen app launch
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              <span>Installed in Full Screen</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              data-testid="install-app-cta"
              className="px-4 py-2.5 rounded-xl bg-[#00E676] text-slate-950 text-xs sm:text-sm font-extrabold hover:brightness-105 transition cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>
                {isInstallable
                  ? 'Install App Now'
                  : isIOS
                    ? 'Install on iPhone / iPad'
                    : 'Install App'}
              </span>
              {!isInstallable &&
                (showSteps ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                ))}
            </button>
          )}
          <FullscreenButton onNotify={onNotify} />
        </div>
      </div>

      {/* Inline Step-by-Step Guide (shown immediately when tapped if browser doesn't fire native prompt yet) */}
      {!isInstalled && showSteps && (
        <div
          data-testid="install-app-guide"
          className="rounded-2xl border border-emerald-200/80 dark:border-slate-700 bg-[#F5FDF8] dark:bg-slate-800/70 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Install instructions by device">
            {(
              [
                { id: 'android', label: 'Android (Chrome)', icon: <Smartphone className="w-3.5 h-3.5" /> },
                { id: 'ios', label: 'iPhone / iPad (Safari)', icon: <Share className="w-3.5 h-3.5" /> },
                { id: 'desktop', label: 'Desktop (Chrome / Edge)', icon: <Monitor className="w-3.5 h-3.5" /> },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                    selected
                      ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-emerald-50'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'android' && (
            <ol className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Open the app link in <strong>Chrome</strong> (or install the APK built with PWABuilder).
              </li>
              <li>
                Tap the <strong>three-dots menu</strong> in the top-right corner.
              </li>
              <li>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong> — it will launch in full screen with no address bar.
              </li>
            </ol>
          )}

          {activeTab === 'ios' && (
            <ol className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Open the app link in <strong>Safari</strong> on iPhone or iPad.
              </li>
              <li>
                Tap the <strong>Share</strong> button at the bottom toolbar.
              </li>
              <li>
                Scroll down and choose <strong>Add to Home Screen</strong>, then launch it from your home screen in full screen.
              </li>
            </ol>
          )}

          {activeTab === 'desktop' && (
            <ol className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                In <strong>Chrome</strong> or <strong>Edge</strong>, click the <strong>Install icon</strong> on the right side of the address bar.
              </li>
              <li>
                Confirm <strong>Install</strong> to open Emerald Beat Lab in its own clean app window.
              </li>
              <li>
                Use <strong>Full Screen</strong> anytime to hide the top bar while making beats offline.
              </li>
            </ol>
          )}
        </div>
      )}
    </section>
  );
};
