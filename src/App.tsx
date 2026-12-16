import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  FileText,
  DownloadCloud,
  Store,
  Code2,
  Cpu,
  FolderX,
  Briefcase,
  Sun,
  Moon,
  Monitor,
  Smartphone,
  Menu,
  X,
  Shield,
  PackageSearch,
  Rocket,
} from 'lucide-react';
import { DashboardHome, type ModuleId } from './components/DashboardHome';
import { PaperKnifeModule } from './components/PaperKnifeModule';
import { SealModule } from './components/SealModule';
import { OpenApkModule } from './components/OpenApkModule';
import { VpnNetworkModule } from './components/VpnNetworkModule';
import { ApkToolboxModule } from './components/ApkToolboxModule';
import { CompilersModule } from './components/CompilersModule';
import { OfflineAiModule } from './components/OfflineAiModule';
import { CleanerModule } from './components/CleanerModule';
import { OfficeModule } from './components/OfficeModule';
import { UtilitiesReleaseModule } from './components/UtilitiesReleaseModule';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallModal';
import {
  DownloadsHeaderButton,
  DownloadsManagerModal,
  DownloadToastHost,
} from './components/DownloadsManager';

const NAV_ITEMS: {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutGrid },
  { id: 'paperknife', label: 'ForgePDF', shortLabel: 'PDF', icon: FileText },
  { id: 'seal', label: 'MediaVault', shortLabel: 'Media', icon: DownloadCloud },
  { id: 'openapk', label: 'AppHub', shortLabel: 'Apps', icon: Store },
  { id: 'vpn', label: 'VPN & NetGuard', shortLabel: 'VPN', icon: Shield },
  { id: 'apk-lab', label: 'APK Lab', shortLabel: 'APK', icon: PackageSearch },
  { id: 'compilers', label: 'Code Compilers', shortLabel: 'Code', icon: Code2 },
  { id: 'offline-ai', label: 'Offline AI', shortLabel: 'AI', icon: Cpu },
  { id: 'cleaner', label: 'Residue Cleaner', shortLabel: 'Clean', icon: FolderX },
  { id: 'office', label: 'Office Mini', shortLabel: 'Office', icon: Briefcase },
  { id: 'releases', label: 'Releases & Tools', shortLabel: 'Release', icon: Rocket },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);

  const [activePlatform, setActivePlatform] = useState<'windows' | 'android'>(() => {
    if (typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)) {
      return 'android';
    }
    return 'windows';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('arsenal_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('arsenal_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const handleNavigate = (id: ModuleId) => {
    setActiveModule(id);
    setMobileDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FA] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Desktop (Windows) Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 bg-white dark:bg-[#101622] border-r border-slate-200 dark:border-slate-800 z-30">
        {/* Single-line Brand Wordmark */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <img
            src="/icon.svg"
            alt="Arsenal emblem"
            className="w-7 h-7 rounded-md shrink-0"
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Arsenal
          </span>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Arsenal suites" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Environment & Theme Controls */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setActivePlatform('windows')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium ${
                activePlatform === 'windows'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Win
            </button>
            <button
              type="button"
              onClick={() => setActivePlatform('android')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium ${
                activePlatform === 'android'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Android
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="w-full flex items-center justify-between px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70"
          >
            <span>{darkMode ? 'Dark Surface' : 'Light Surface'}</span>
            {darkMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Bar (Compact 52px on Mobile, 64px on Desktop) */}
        <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/95 dark:bg-[#101622]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon.svg"
              alt="Arsenal logo"
              className="w-6 h-6 rounded-md lg:hidden shrink-0"
            />
            <span className="font-display font-bold text-base text-slate-900 dark:text-white lg:hidden whitespace-nowrap">
              Arsenal
            </span>
            <span className="hidden sm:inline lg:hidden text-slate-300 dark:text-slate-700">/</span>
            <span className="hidden sm:inline text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              <span className="hidden lg:inline text-slate-400 dark:text-slate-500">Arsenal / </span>
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setDarkMode((d) => !d)}
              className="lg:hidden p-2 min-h-[40px] min-w-[40px] rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <DownloadsHeaderButton onOpen={() => setDownloadsOpen(true)} />
            <PWAInstallButton compact />
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeModule === 'overview' && (
            <DashboardHome
              activePlatform={activePlatform}
              onPlatformChange={setActivePlatform}
              onNavigate={handleNavigate}
            />
          )}
          {activeModule === 'paperknife' && <PaperKnifeModule />}
          {activeModule === 'seal' && <SealModule activePlatform={activePlatform} />}
          {activeModule === 'openapk' && <OpenApkModule />}
          {activeModule === 'vpn' && <VpnNetworkModule />}
          {activeModule === 'apk-lab' && <ApkToolboxModule />}
          {activeModule === 'compilers' && <CompilersModule />}
          {activeModule === 'offline-ai' && <OfflineAiModule />}
          {activeModule === 'cleaner' && <CleanerModule activePlatform={activePlatform} />}
          {activeModule === 'office' && <OfficeModule />}
          {activeModule === 'releases' && <UtilitiesReleaseModule />}
        </main>
      </div>

      {/* Android / Mobile Fixed Bottom Tab Bar (56px height -> total fixed mobile chrome <= 13%) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 pb-safe bg-white/95 dark:bg-[#101622]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutGrid },
            { id: 'paperknife', label: 'PDF', icon: FileText },
            { id: 'compilers', label: 'Code', icon: Code2 },
            { id: 'office', label: 'Office', icon: Briefcase },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 ${
                active
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 ${
            mobileDrawerOpen ||
            activeModule === 'seal' ||
            activeModule === 'openapk' ||
            activeModule === 'vpn' ||
            activeModule === 'apk-lab' ||
            activeModule === 'offline-ai' ||
            activeModule === 'cleaner' ||
            activeModule === 'releases'
              ? 'text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] leading-none">All Tools</span>
        </button>
      </nav>

      {/* Mobile Bottom Sheet Drawer for All 7 Suites */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All Arsenal Tools"
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-white dark:bg-[#121826] border-t border-slate-200 dark:border-slate-800 p-5 pb-8 space-y-4 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                All Arsenal Suites
              </h2>
              <button
                type="button"
                aria-label="Close tools drawer"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                const isLastOdd =
                  NAV_ITEMS.length % 2 === 1 && idx === NAV_ITEMS.length - 1;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-3 min-h-[48px] rounded-xl border text-left text-xs font-semibold ${
                      isLastOdd ? 'col-span-2' : ''
                    } ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Target OS Profile</span>
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
                {(['windows', 'android'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActivePlatform(p)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                      activePlatform === p
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <DownloadsManagerModal open={downloadsOpen} onClose={() => setDownloadsOpen(false)} />
      <DownloadToastHost onOpenLibrary={() => setDownloadsOpen(true)} />
      <OfflineBanner />
    </div>
  );
}
