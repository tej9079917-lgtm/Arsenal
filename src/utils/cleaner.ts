export type CleanerPlatform = 'windows' | 'android';
export type CleanerCategory = 'uninstalled-residue' | 'hidden-folder' | 'empty-dir' | 'cache-temp';
export type CleanerSafety = 'safe' | 'review' | 'protected';

export interface ResidueItem {
  id: string;
  name: string;
  path: string;
  platform: CleanerPlatform;
  category: CleanerCategory;
  safety: CleanerSafety;
  sizeBytes: number;
  fileCount: number;
  lastModifiedDaysAgo: number;
  associatedApp: string;
  reason: string;
  isHidden: boolean;
  source: 'profile' | 'local-fs';
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export const DEFAULT_RESIDUE_ITEMS: ResidueItem[] = [
  // Windows items
  {
    id: 'win-1',
    name: '.adobe-cache-orphan',
    path: 'C:\\Users\\User\\AppData\\Local\\.adobe-cache-orphan',
    platform: 'windows',
    category: 'uninstalled-residue',
    safety: 'safe',
    sizeBytes: 428_500_000,
    fileCount: 1420,
    lastModifiedDaysAgo: 94,
    associatedApp: 'Adobe Creative Cloud (Uninstalled)',
    reason: 'Parent executable missing from Program Files and Registry uninstall keys.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'win-2',
    name: 'DiscordPTB-Leftover',
    path: 'C:\\Users\\User\\AppData\\Roaming\\DiscordPTB',
    platform: 'windows',
    category: 'uninstalled-residue',
    safety: 'safe',
    sizeBytes: 186_200_000,
    fileCount: 612,
    lastModifiedDaysAgo: 62,
    associatedApp: 'Discord PTB (Uninstalled)',
    reason: 'Orphaned Electron cache and GPUCache from removed application.',
    isHidden: false,
    source: 'profile',
  },
  {
    id: 'win-3',
    name: '.dx-shader-stale',
    path: 'C:\\Users\\User\\AppData\\Local\\Temp\\.dx-shader-stale',
    platform: 'windows',
    category: 'hidden-folder',
    safety: 'safe',
    sizeBytes: 312_900_000,
    fileCount: 388,
    lastModifiedDaysAgo: 41,
    associatedApp: 'DirectX Shader Cache',
    reason: 'Hidden stale compiled shaders unused for over 30 days.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'win-4',
    name: '.vscode-insiders-old',
    path: 'C:\\Users\\User\\.vscode-insiders-old',
    platform: 'windows',
    category: 'hidden-folder',
    safety: 'review',
    sizeBytes: 540_000_000,
    fileCount: 4180,
    lastModifiedDaysAgo: 120,
    associatedApp: 'VS Code Insiders (Uninstalled)',
    reason: 'Hidden extension directory left behind after uninstall. Review before removing custom snippets.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'win-5',
    name: '.empty-installer-tmp',
    path: 'C:\\ProgramData\\.empty-installer-tmp',
    platform: 'windows',
    category: 'empty-dir',
    safety: 'safe',
    sizeBytes: 0,
    fileCount: 0,
    lastModifiedDaysAgo: 185,
    associatedApp: 'MSI Installer',
    reason: 'Zero-byte hidden directory with no active file handles.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'win-6',
    name: 'CrashDumps',
    path: 'C:\\Users\\User\\AppData\\Local\\CrashDumps',
    platform: 'windows',
    category: 'cache-temp',
    safety: 'safe',
    sizeBytes: 245_800_000,
    fileCount: 14,
    lastModifiedDaysAgo: 23,
    associatedApp: 'Windows Error Reporting',
    reason: 'Old memory dump (.dmp) diagnostic logs safe to purge.',
    isHidden: false,
    source: 'profile',
  },
  {
    id: 'win-7',
    name: '.ssh',
    path: 'C:\\Users\\User\\.ssh',
    platform: 'windows',
    category: 'hidden-folder',
    safety: 'protected',
    sizeBytes: 16_384,
    fileCount: 4,
    lastModifiedDaysAgo: 3,
    associatedApp: 'OpenSSH Keys',
    reason: 'Protected security directory — locked against accidental cleanup.',
    isHidden: true,
    source: 'profile',
  },
  // Android items
  {
    id: 'and-1',
    name: 'com.tencent.ig.residual',
    path: '/storage/emulated/0/Android/obb/com.tencent.ig',
    platform: 'android',
    category: 'uninstalled-residue',
    safety: 'safe',
    sizeBytes: 1_180_000_000,
    fileCount: 12,
    lastModifiedDaysAgo: 78,
    associatedApp: 'Uninstalled Game Package',
    reason: 'Package ID not installed in PackageManager; orphaned OBB asset pack.',
    isHidden: false,
    source: 'profile',
  },
  {
    id: 'and-2',
    name: '.thumbnails',
    path: '/storage/emulated/0/DCIM/.thumbnails',
    platform: 'android',
    category: 'hidden-folder',
    safety: 'safe',
    sizeBytes: 394_400_000,
    fileCount: 2890,
    lastModifiedDaysAgo: 12,
    associatedApp: 'Android MediaStore',
    reason: 'Hidden thumbnail index cache; automatically rebuilt only for current photos.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'and-3',
    name: '.estrongs',
    path: '/storage/emulated/0/.estrongs',
    platform: 'android',
    category: 'uninstalled-residue',
    safety: 'safe',
    sizeBytes: 64_200_000,
    fileCount: 185,
    lastModifiedDaysAgo: 210,
    associatedApp: 'ES File Explorer (Uninstalled)',
    reason: 'Hidden residue folder left in internal storage root after uninstall.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'and-4',
    name: '.Shared',
    path: '/storage/emulated/0/Android/media/com.whatsapp/WhatsApp/.Shared',
    platform: 'android',
    category: 'cache-temp',
    safety: 'safe',
    sizeBytes: 128_700_000,
    fileCount: 94,
    lastModifiedDaysAgo: 35,
    associatedApp: 'WhatsApp Media Staging',
    reason: 'Temporary hidden forwarding cache files.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'and-5',
    name: '.trash-gallery',
    path: '/storage/emulated/0/Pictures/.trash-gallery',
    platform: 'android',
    category: 'hidden-folder',
    safety: 'review',
    sizeBytes: 276_000_000,
    fileCount: 68,
    lastModifiedDaysAgo: 29,
    associatedApp: 'Gallery Bin',
    reason: 'Recently deleted media staged in hidden bin. Review before permanent purge.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'and-6',
    name: '.empty-obb-cache',
    path: '/storage/emulated/0/Android/data/.empty-obb-cache',
    platform: 'android',
    category: 'empty-dir',
    safety: 'safe',
    sizeBytes: 0,
    fileCount: 0,
    lastModifiedDaysAgo: 140,
    associatedApp: 'Orphaned App Directory',
    reason: 'Empty hidden directory with zero files.',
    isHidden: true,
    source: 'profile',
  },
  {
    id: 'and-7',
    name: '.nomedia-vault',
    path: '/storage/emulated/0/Documents/.nomedia-vault',
    platform: 'android',
    category: 'hidden-folder',
    safety: 'protected',
    sizeBytes: 42_000_000,
    fileCount: 19,
    lastModifiedDaysAgo: 2,
    associatedApp: 'User Private Vault',
    reason: 'Protected user directory — locked from bulk cleanup.',
    isHidden: true,
    source: 'profile',
  },
];

export function calculateCleanerSummary(items: ResidueItem[]) {
  let totalReclaimableBytes = 0;
  let safeBytes = 0;
  let reviewBytes = 0;
  let hiddenCount = 0;
  let emptyCount = 0;

  for (const item of items) {
    if (item.safety !== 'protected') {
      totalReclaimableBytes += item.sizeBytes;
    }
    if (item.safety === 'safe') safeBytes += item.sizeBytes;
    if (item.safety === 'review') reviewBytes += item.sizeBytes;
    if (item.isHidden) hiddenCount++;
    if (item.category === 'empty-dir') emptyCount++;
  }

  return {
    totalReclaimableBytes,
    safeBytes,
    reviewBytes,
    hiddenCount,
    emptyCount,
    totalItems: items.length,
  };
}

export function classifyLocalFolder(name: string, fileCount: number, sizeBytes: number): {
  category: CleanerCategory;
  safety: CleanerSafety;
  reason: string;
} {
  const lower = name.toLowerCase();
  const protectedNames = ['.git', '.ssh', '.gnupg', '.env'];
  if (protectedNames.includes(lower)) {
    return {
      category: 'hidden-folder',
      safety: 'protected',
      reason: 'Protected developer/security dot-folder.',
    };
  }
  if (fileCount === 0 && sizeBytes === 0) {
    return {
      category: 'empty-dir',
      safety: 'safe',
      reason: 'Empty directory containing zero files.',
    };
  }
  if (
    lower.includes('cache') ||
    lower.includes('tmp') ||
    lower.includes('temp') ||
    lower.includes('thumb') ||
    lower === '.ds_store' ||
    lower === 'thumbs.db'
  ) {
    return {
      category: 'cache-temp',
      safety: 'safe',
      reason: 'Temporary cache or thumbnail folder safe to clean.',
    };
  }
  if (lower.startsWith('.')) {
    return {
      category: 'hidden-folder',
      safety: 'review',
      reason: 'Hidden dot-folder found in selected directory. Review before removing.',
    };
  }
  return {
    category: 'uninstalled-residue',
    safety: 'review',
    reason: 'User-selected directory item flagged for inspection.',
  };
}

export function generateCleanupScript(
  selectedItems: ResidueItem[],
  platform: CleanerPlatform
): { filename: string; content: string } {
  const safeTargets = selectedItems.filter((i) => i.safety !== 'protected');
  if (platform === 'windows') {
    const lines = [
      '# Arsenal Residue & Hidden Folder Cleanup Script (Windows PowerShell)',
      '# Review paths carefully before executing.',
      '$ErrorActionPreference = "Continue"',
      '',
      ...safeTargets.map(
        (item) =>
          `if (Test-Path -LiteralPath "${item.path}") { Remove-Item -LiteralPath "${item.path}" -Recurse -Force; Write-Host "Removed: ${item.path}" }`
      ),
      '',
      'Write-Host "Arsenal cleanup complete."',
    ];
    return { filename: 'arsenal-windows-cleanup.ps1', content: lines.join('\r\n') };
  }

  const lines = [
    '#!/usr/bin/env bash',
    '# Arsenal Residue & Hidden Folder Cleanup Script (Android ADB / Termux)',
    'set -e',
    '',
    ...safeTargets.map((item) => `rm -rf "${item.path}" && echo "Removed: ${item.path}"`),
    '',
    'echo "Arsenal Android cleanup complete."',
  ];
  return { filename: 'arsenal-android-cleanup.sh', content: lines.join('\n') };
}
