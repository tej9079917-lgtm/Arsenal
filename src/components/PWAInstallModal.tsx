import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Monitor, Smartphone, X, CheckCircle2, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, platformHint, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 min-h-[38px] text-xs' : 'px-3.5 py-2 min-h-[40px] text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5" />
        <span className="sm:hidden">Install</span>
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Arsenal on Windows and Android"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Install Arsenal on Windows & Android
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Arsenal is configured as an offline-capable standalone Progressive Web App.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close install instructions"
                  onClick={() => setShowGuide(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  className={`p-4 rounded-xl border space-y-2 ${
                    platformHint === 'windows'
                      ? 'border-blue-500/60 bg-blue-50/40 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Monitor className="w-4 h-4 text-blue-600" />
                    Windows 10 / 11
                  </div>
                  <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal pl-4">
                    <li>Open Arsenal in Microsoft Edge or Google Chrome.</li>
                    <li>Click the Install icon in the address bar (or Menu → Apps → Install Arsenal).</li>
                    <li>Pin Arsenal to your Start Menu or Taskbar for offline desktop access.</li>
                  </ol>
                </div>

                <div
                  className={`p-4 rounded-xl border space-y-2 ${
                    platformHint === 'android'
                      ? 'border-blue-500/60 bg-blue-50/40 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Smartphone className="w-4 h-4 text-blue-600" />
                    Android Mobile
                  </div>
                  <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal pl-4">
                    <li>Open Arsenal in Chrome, Brave, or Edge on Android.</li>
                    <li>Tap the top-right browser menu (⋮) and choose "Install app" or "Add to Home screen".</li>
                    <li>Launch from your Android app drawer with full-screen standalone chrome.</li>
                  </ol>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Service worker & offline cache active for local PDF, Office, and Compiler tools.</span>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="fixed bottom-16 lg:bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Local tools and cached data active.</span>
    </div>
  );
};
