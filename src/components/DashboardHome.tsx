import React from 'react';
import {
  FileText,
  DownloadCloud,
  Store,
  Code2,
  Cpu,
  FolderX,
  Briefcase,
  ArrowRight,
  Monitor,
  Smartphone,
  Shield,
  PackageSearch,
  Rocket,
} from 'lucide-react';
import { DEFAULT_RESIDUE_ITEMS, calculateCleanerSummary, formatBytes } from '../utils/cleaner';
import { INITIAL_OPENAPK_CATALOG } from '../data/openApkCatalog';
import { OFFLINE_AI_MODELS } from '../data/offlineModels';
import { COMPILER_LANGUAGES } from '../utils/codeRunner';

export type ModuleId =
  | 'overview'
  | 'paperknife'
  | 'seal'
  | 'openapk'
  | 'vpn'
  | 'apk-lab'
  | 'compilers'
  | 'offline-ai'
  | 'cleaner'
  | 'office'
  | 'releases';

interface DashboardHomeProps {
  activePlatform: 'windows' | 'android';
  onPlatformChange: (p: 'windows' | 'android') => void;
  onNavigate: (id: ModuleId) => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  activePlatform,
  onPlatformChange,
  onNavigate,
}) => {
  const cleanerStats = calculateCleanerSummary(
    DEFAULT_RESIDUE_ITEMS.filter((i) => i.platform === activePlatform)
  );

  const suites: {
    id: ModuleId;
    title: string;
    origin: string;
    summary: string;
    metric: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'paperknife',
      title: 'PaperKnife PDF Studio',
      origin: 'potatameister/PaperKnife',
      summary:
        'Merge, split, rotate, draw signatures, watermark, paginate, compress, repair, compare, and inspect PDFs completely client-side.',
      metric: '13 Local PDF Tools · Zero Server',
      icon: FileText,
    },
    {
      id: 'seal',
      title: 'Seal Media Downloader',
      origin: 'junkfood02/Seal',
      summary:
        'Full yt-dlp graphical workbench with audio extraction, mutagen metadata & thumbnails, subtitles, playlists, aria2c, and script templates.',
      metric: '1,700+ Extractors · .bat & Termux .sh',
      icon: DownloadCloud,
    },
    {
      id: 'openapk',
      title: 'OpenAPK FOSS Store',
      origin: 'mobilenetworkltd/openapk',
      summary:
        'Curated zero-tracker open-source app directory with permissions auditing, SHA-256 verification, direct releases, and community submissions.',
      metric: `${INITIAL_OPENAPK_CATALOG.length} Verified Packages · Direct Releases`,
      icon: Store,
    },
    {
      id: 'vpn',
      title: 'VPN & Network Guard',
      origin: 'WireGuard · OpenVPN · DNS',
      summary:
        'Generate WireGuard & OpenVPN tunnel configs with local RFC 7748 keys, Android Private DNS ad-block hosts, and IPv4 CIDR subnet calculations.',
      metric: 'WireGuard .conf & .ovpn · Ad-Block Hosts',
      icon: Shield,
    },
    {
      id: 'apk-lab',
      title: 'APK Lab & Android Toolbox',
      origin: 'Binary Inspector · ADB · Permissions',
      summary:
        'Parse binary APK/ZIP central directories locally for manifests, DEX files, native ABIs, and SHA-256 hashes, plus ADB/scrcpy scripts and permission audits.',
      metric: 'Local ZIP Parser · 8 ADB Workflows',
      icon: PackageSearch,
    },
    {
      id: 'compilers',
      title: 'Polyglot Code Compilers',
      origin: 'Local Offline IDE',
      summary:
        'Multi-file editor with syntax diagnostics, compiler flags, stdin, live HTML preview, SQL table engine, Python, JS/TS, C/C++, Java, Rust, and Go.',
      metric: `${COMPILER_LANGUAGES.length} Languages · Instant Local Run`,
      icon: Code2,
    },
    {
      id: 'offline-ai',
      title: 'Offline AI Hub',
      origin: 'GGUF & WebGPU Cache',
      summary:
        'Download quantized offline models sized for Android phones or Windows desktops, inspect device WebGPU/RAM readiness, and prompt locally.',
      metric: `${OFFLINE_AI_MODELS.length} Model Packs · Local Cache`,
      icon: Cpu,
    },
    {
      id: 'cleaner',
      title: 'Storage & Residue Cleaner',
      origin: 'Hidden Folders & Orphans',
      summary:
        'Scan real local directories or OS residue profiles to safely quarantine hidden dot-folders, empty dirs, and uninstalled app leftovers.',
      metric: `${formatBytes(cleanerStats.totalReclaimableBytes)} Reclaimable · Quarantine Undo`,
      icon: FolderX,
    },
    {
      id: 'releases',
      title: 'Auto-Release & Security Vault',
      origin: 'GitHub CI (.exe / .apk) · AES-256',
      summary:
        'Trigger automated GitHub Releases for Windows .exe & Android .apk builds, encrypt secrets with AES-256-GCM, hash files, and generate offline SVG matrices.',
      metric: 'GitHub Actions CI · Web Crypto Vault',
      icon: Rocket,
    },
    {
      id: 'office',
      title: 'Arsenal Office Mini',
      origin: 'Word · Excel · PowerPoint',
      summary:
        'Rich document editor (.doc/.html), formula-driven spreadsheet engine (=SUM, =IF, charts, .csv/.xls), and slide presentation studio.',
      metric: '3 Native Suites · Local Auto-Save',
      icon: Briefcase,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Focused Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Windows Desktop & Android APK All-in-One Utility Workstation
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
            Every essential local tool, unified in Arsenal.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Run PaperKnife PDF tools, Seal media downloads, OpenAPK discovery, WireGuard VPN & DNS
            guard, binary APK inspector, 12 coding compilers, offline AI, residue cleanup, GitHub
            auto-releases, and mini Word, Excel & PowerPoint in one workspace.
          </p>
        </div>

        {/* Target Environment Switch */}
        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Device Profile
          </span>
          <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onPlatformChange('windows')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activePlatform === 'windows'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Monitor className="w-4 h-4" />
              Windows
            </button>
            <button
              type="button"
              onClick={() => onPlatformChange('android')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activePlatform === 'android'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              Android
            </button>
          </div>
        </div>
      </div>

      {/* 10 Integrated Modules Grid (9 cards in 3 balanced desktop rows + 1 full-width Office Suite anchor) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {suites.slice(0, 9).map((suite) => {
          const Icon = suite.icon;
          return (
            <button
              key={suite.id}
              type="button"
              onClick={() => onNavigate(suite.id)}
              className="group text-left bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 dark:hover:border-blue-500/60 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {suite.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {suite.origin}
                  </p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {suite.summary}
                </p>
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums pt-3 border-t border-slate-100 dark:border-slate-800">
                {suite.metric}
              </p>
            </button>
          );
        })}

        {(() => {
          const officeSuite = suites[9];
          const Icon = officeSuite.icon;
          return (
            <div className="md:col-span-2 xl:col-span-3 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {officeSuite.title}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {officeSuite.origin}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {officeSuite.summary}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('office')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Open Word, Excel & PowerPoint
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
