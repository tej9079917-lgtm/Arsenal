export interface OpenApkApp {
  id: string;
  name: string;
  packageId: string;
  developer: string;
  category:
    | 'Productivity'
    | 'Multimedia'
    | 'Security & Privacy'
    | 'Development'
    | 'System'
    | 'Connectivity'
    | 'Utilities';
  platforms: ('Android APK' | 'Windows')[];
  version: string;
  updatedAt: string;
  sizeMb: number;
  license: string;
  minAndroid: string;
  stars: number;
  summary: string;
  repoUrl: string;
  releaseUrl: string;
  permissions: string[];
  sha256Prefix: string;
  zeroTrackers: boolean;
}

export const INITIAL_OPENAPK_CATALOG: OpenApkApp[] = [
  {
    id: 'forgepdf-local',
    name: 'ForgePDF Local',
    packageId: 'com.arsenal.forgepdf',
    developer: 'Arsenal Suite',
    category: 'Productivity',
    platforms: ['Android APK', 'Windows'],
    version: '1.0.0',
    updatedAt: '2026-12-15',
    sizeMb: 18.4,
    license: 'GPL-3.0',
    minAndroid: 'Android 8.0+',
    stars: 4200,
    summary:
      'Privacy-first zero-server PDF swiss army knife for merging, splitting, signing, watermarking, compressing, and repairing documents completely offline.',
    repoUrl: 'https://github.com/tej9079917-lgtm/Arsenal',
    releaseUrl: 'https://github.com/tej9079917-lgtm/Arsenal/releases',
    permissions: ['Read local PDF documents', 'Write exported PDFs (Zero internet permission)'],
    sha256Prefix: '9a4f82e1c7b0d431',
    zeroTrackers: true,
  },
  {
    id: 'mediavault-cli',
    name: 'MediaVault CLI',
    packageId: 'com.arsenal.mediavault',
    developer: 'Arsenal Suite',
    category: 'Multimedia',
    platforms: ['Android APK', 'Windows'],
    version: '1.0.0',
    updatedAt: '2026-12-15',
    sizeMb: 42.6,
    license: 'GPL-3.0',
    minAndroid: 'Android 7.0+',
    stars: 19800,
    summary:
      'Cross-platform video and audio downloader powered by yt-dlp with aria2c acceleration, mutagen metadata embedding, subtitle muxing, and custom templates.',
    repoUrl: 'https://github.com/tej9079917-lgtm/Arsenal',
    releaseUrl: 'https://github.com/tej9079917-lgtm/Arsenal/releases',
    permissions: ['Internet access', 'Storage media write', 'Foreground download service'],
    sha256Prefix: '4c19e0ab55f81e22',
    zeroTrackers: true,
  },
  {
    id: 'localsend',
    name: 'LocalSend',
    packageId: 'org.localsend.localsend_app',
    developer: 'Tien Do Nam',
    category: 'Connectivity',
    platforms: ['Android APK', 'Windows'],
    version: '1.16.1',
    updatedAt: '2026-12-12',
    sizeMb: 24.8,
    license: 'MIT',
    minAndroid: 'Android 6.0+',
    stars: 56400,
    summary:
      'Share files, folders, and clipboard messages to nearby Windows and Android devices over local Wi-Fi with TLS encryption and no internet required.',
    repoUrl: 'https://github.com/localsend/localsend',
    releaseUrl: 'https://github.com/localsend/localsend/releases',
    permissions: ['Local Wi-Fi multicast', 'Storage read/write'],
    sha256Prefix: '7b81c4f9201aa390',
    zeroTrackers: true,
  },
  {
    id: 'sd-maid-se',
    name: 'SD Maid SE',
    packageId: 'eu.darken.sdmse',
    developer: 'd4rken',
    category: 'System',
    platforms: ['Android APK'],
    version: '1.3.4',
    updatedAt: '2026-12-11',
    sizeMb: 14.2,
    license: 'GPL-3.0',
    minAndroid: 'Android 8.0+',
    stars: 5100,
    summary:
      'CorpseFinder and storage analyzer built to detect residual directories left behind by uninstalled Android applications and clean hidden caches.',
    repoUrl: 'https://github.com/d4rken-org/sdmaid-se',
    releaseUrl: 'https://github.com/d4rken-org/sdmaid-se/releases',
    permissions: ['All files access (optional)', 'Usage stats for cache calculation'],
    sha256Prefix: '31fe9b44a0c17782',
    zeroTrackers: true,
  },
  {
    id: 'termux',
    name: 'Termux',
    packageId: 'com.termux',
    developer: 'Termux Maintainers',
    category: 'Development',
    platforms: ['Android APK'],
    version: '0.118.1',
    updatedAt: '2026-11-29',
    sizeMb: 98.5,
    license: 'GPL-3.0',
    minAndroid: 'Android 7.0+',
    stars: 38200,
    summary:
      'Full Linux terminal emulator and APT package environment for Android supporting GCC, Clang, Python, Node.js, Rust, Go, and yt-dlp natively.',
    repoUrl: 'https://github.com/termux/termux-app',
    releaseUrl: 'https://github.com/termux/termux-app/releases',
    permissions: ['Storage access', 'Wake lock for background builds'],
    sha256Prefix: 'e7302d11b40899f1',
    zeroTrackers: true,
  },
  {
    id: 'keepassdx',
    name: 'KeePassDX',
    packageId: 'com.kunzisoft.keepass.free',
    developer: 'Kunzisoft',
    category: 'Security & Privacy',
    platforms: ['Android APK'],
    version: '4.1.0',
    updatedAt: '2026-12-04',
    sizeMb: 12.1,
    license: 'GPL-3.0',
    minAndroid: 'Android 5.0+',
    stars: 5900,
    summary:
      'Offline encrypted password manager supporting KDBX vaults, hardware keys, biometric unlock, and zero cloud dependency.',
    repoUrl: 'https://github.com/Kunzisoft/KeePassDX',
    releaseUrl: 'https://github.com/Kunzisoft/KeePassDX/releases',
    permissions: ['Biometric hardware', 'Autofill service (No internet permission)'],
    sha256Prefix: '6d04fa9921e7bb14',
    zeroTrackers: true,
  },
  {
    id: 'obtainium',
    name: 'Obtainium',
    packageId: 'dev.imranr.obtainium',
    developer: 'ImranR98',
    category: 'System',
    platforms: ['Android APK'],
    version: '1.1.32',
    updatedAt: '2026-12-13',
    sizeMb: 28.9,
    license: 'GPL-3.0',
    minAndroid: 'Android 8.0+',
    stars: 9200,
    summary:
      'Get Android app updates straight from the official GitHub, GitLab, Codeberg, and F-Droid release pages without intermediary app stores.',
    repoUrl: 'https://github.com/ImranR98/Obtainium',
    releaseUrl: 'https://github.com/ImranR98/Obtainium/releases',
    permissions: ['Request install packages', 'Background update checks'],
    sha256Prefix: '8f11ab304d92cc71',
    zeroTrackers: true,
  },
  {
    id: 'vlc-mobile',
    name: 'VLC Media Player',
    packageId: 'org.videolan.vlc',
    developer: 'VideoLAN',
    category: 'Multimedia',
    platforms: ['Android APK', 'Windows'],
    version: '3.6.2',
    updatedAt: '2026-12-01',
    sizeMb: 64.0,
    license: 'GPL-2.0',
    minAndroid: 'Android 5.0+',
    stars: 14700,
    summary:
      'Cross-platform open-source media player capable of playing virtually any audio or video codec, network stream, and multi-track subtitle file.',
    repoUrl: 'https://code.videolan.org/videolan/vlc-android',
    releaseUrl: 'https://www.videolan.org/vlc/',
    permissions: ['Media read access', 'Audio playback control'],
    sha256Prefix: '1b9c88e002d5431a',
    zeroTrackers: true,
  },
  {
    id: 'kiwix',
    name: 'Kiwix Offline Reader',
    packageId: 'org.kiwix.kiwixmobile',
    developer: 'Kiwix Team',
    category: 'Utilities',
    platforms: ['Android APK', 'Windows'],
    version: '3.12.0',
    updatedAt: '2026-11-24',
    sizeMb: 34.5,
    license: 'GPL-3.0',
    minAndroid: 'Android 7.0+',
    stars: 4600,
    summary:
      'Carry Wikipedia, Stack Overflow, MDN docs, and Project Gutenberg completely offline in compressed ZIM archives on Windows and Android.',
    repoUrl: 'https://github.com/kiwix/kiwix-android',
    releaseUrl: 'https://github.com/kiwix/kiwix-android/releases',
    permissions: ['Storage read/write for ZIM libraries'],
    sha256Prefix: '5a70cc3199e4bb02',
    zeroTrackers: true,
  },
  {
    id: 'newpipe',
    name: 'NewPipe',
    packageId: 'org.schabi.newpipe',
    developer: 'TeamNewPipe',
    category: 'Multimedia',
    platforms: ['Android APK'],
    version: '0.27.4',
    updatedAt: '2026-12-07',
    sizeMb: 11.8,
    license: 'GPL-3.0',
    minAndroid: 'Android 5.0+',
    stars: 32400,
    summary:
      'Lightweight privacy-friendly streaming frontend with background playback, local subscriptions, and direct audio/video export without Google Services.',
    repoUrl: 'https://github.com/TeamNewPipe/NewPipe',
    releaseUrl: 'https://github.com/TeamNewPipe/NewPipe/releases',
    permissions: ['Internet access', 'Picture-in-picture overlay'],
    sha256Prefix: 'c821f0473a109eb5',
    zeroTrackers: true,
  },
];
