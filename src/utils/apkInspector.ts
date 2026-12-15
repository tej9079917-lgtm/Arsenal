export interface ApkZipEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  compressionMethod: number;
}

export interface ApkInspectionReport {
  fileName: string;
  fileSizeBytes: number;
  sha256: string;
  entries: ApkZipEntry[];
  hasManifest: boolean;
  dexFiles: string[];
  abis: string[];
  signatureFiles: string[];
  totalUncompressedBytes: number;
}

export const ANDROID_PERMISSION_AUDIT: {
  permission: string;
  risk: 'high' | 'medium' | 'low';
  explanation: string;
}[] = [
  {
    permission: 'android.permission.REQUEST_INSTALL_PACKAGES',
    risk: 'high',
    explanation: 'Allows the app to prompt installation of other APK files (expected for app stores like OpenAPK).',
  },
  {
    permission: 'android.permission.SYSTEM_ALERT_WINDOW',
    risk: 'high',
    explanation: 'Can draw overlays over other apps; often abused for tapjacking if unverified.',
  },
  {
    permission: 'android.permission.MANAGE_EXTERNAL_STORAGE',
    risk: 'high',
    explanation: 'Broad access to all files in internal storage (expected for file managers and residue cleaners).',
  },
  {
    permission: 'android.permission.READ_CONTACTS',
    risk: 'medium',
    explanation: 'Reads your device contact book; unnecessary for offline media or PDF utilities.',
  },
  {
    permission: 'android.permission.ACCESS_FINE_LOCATION',
    risk: 'medium',
    explanation: 'Accesses precise GPS coordinates; audit carefully on non-navigation apps.',
  },
  {
    permission: 'android.permission.INTERNET',
    risk: 'low',
    explanation: 'Allows network connections; offline-only apps like PaperKnife+ omit this completely.',
  },
  {
    permission: 'android.permission.POST_NOTIFICATIONS',
    risk: 'low',
    explanation: 'Displays download progress or background completion notifications.',
  },
];

export function parseZipCentralDirectory(bytes: Uint8Array): ApkZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory (EOCD) signature 0x06054b50 from end
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('File is not a valid APK or ZIP archive (missing ZIP central directory).');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries: ApkZipEntry[] = [];

  let offset = cdOffset;
  for (let i = 0; i < totalEntries && offset + 46 <= bytes.length; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);

    const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLen);
    const name = decoder.decode(nameBytes);

    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      compressionMethod,
    });

    offset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes.buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function inspectApkBytes(
  bytes: Uint8Array,
  fileName: string
): Promise<ApkInspectionReport> {
  const entries = parseZipCentralDirectory(bytes);
  const hash = await sha256Hex(bytes);

  const hasManifest = entries.some((e) => e.name === 'AndroidManifest.xml');
  const dexFiles = entries.filter((e) => e.name.endsWith('.dex')).map((e) => e.name);
  const signatureFiles = entries
    .filter((e) => e.name.startsWith('META-INF/') && /\.(RSA|DSA|EC|SF|MF)$/i.test(e.name))
    .map((e) => e.name);

  const abiSet = new Set<string>();
  for (const e of entries) {
    const m = /^lib\/([^/]+)\//.exec(e.name);
    if (m) abiSet.add(m[1]);
  }

  const totalUncompressedBytes = entries.reduce((sum, e) => sum + e.uncompressedSize, 0);

  return {
    fileName,
    fileSizeBytes: bytes.byteLength,
    sha256: hash,
    entries,
    hasManifest,
    dexFiles,
    abis: Array.from(abiSet),
    signatureFiles,
    totalUncompressedBytes,
  };
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c ^= data[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Generates a valid uncompressed ZIP/APK binary archive in memory so users can test
 * the real binary APK inspector offline without needing an APK file on disk.
 */
export function buildSampleApkBytes(): { bytes: Uint8Array; name: string } {
  const encoder = new TextEncoder();
  const files: { name: string; content: Uint8Array }[] = [
    { name: 'AndroidManifest.xml', content: encoder.encode('AXML_MANIFEST package="com.arsenal.suite" versionName="1.0.0"') },
    { name: 'classes.dex', content: new Uint8Array(4096).fill(0x64) },
    { name: 'resources.arsc', content: new Uint8Array(2048).fill(0x72) },
    { name: 'lib/arm64-v8a/libarsenal_core.so', content: new Uint8Array(6144).fill(0x7f) },
    { name: 'lib/armeabi-v7a/libarsenal_core.so', content: new Uint8Array(5120).fill(0x7f) },
    { name: 'lib/x86_64/libarsenal_core.so', content: new Uint8Array(5632).fill(0x7f) },
    { name: 'META-INF/MANIFEST.MF', content: encoder.encode('Manifest-Version: 1.0\nCreated-By: Arsenal CI\n') },
    { name: 'META-INF/ARSENAL.RSA', content: new Uint8Array(512).fill(0x30) },
    { name: 'assets/public/index.html', content: encoder.encode('<!doctype html><title>Arsenal</title>') },
  ];

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = encoder.encode(f.name);
    const crc = crc32(f.content);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint32(14, crc, true);
    lv.setUint32(18, f.content.length, true);
    lv.setUint32(22, f.content.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, f.content);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, f.content.length, true);
    cv.setUint32(24, f.content.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + f.content.length;
  }

  const cdStart = offset;
  const cdSize = centralParts.reduce((s, p) => s + p.length, 0);

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdStart, true);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of [...localParts, ...centralParts, eocd]) {
    out.set(p, pos);
    pos += p.length;
  }

  return { bytes: out, name: 'Arsenal-v1.0.0-android-universal.apk' };
}

export function buildAdbCommand(action: string, target: string): string {
  const safeTarget = target.trim() || 'com.example.app';
  switch (action) {
    case 'install':
      return `adb install -r -d "${safeTarget.endsWith('.apk') ? safeTarget : `${safeTarget}.apk`}"`;
    case 'install-multiple':
      return `adb install-multiple -r base.apk split_config.arm64_v8a.apk split_config.en.apk`;
    case 'extract':
      return `adb shell pm path ${safeTarget} && adb pull $(adb shell pm path ${safeTarget} | sed 's/package://') ./extracted-${safeTarget}.apk`;
    case 'debloat':
      return `adb shell pm uninstall -k --user 0 ${safeTarget}`;
    case 'restore':
      return `adb shell cmd package install-existing ${safeTarget}`;
    case 'wireless':
      return `adb pair ${safeTarget} && adb connect ${safeTarget}`;
    case 'scrcpy':
      return `scrcpy --max-fps 60 --bit-rate 8M --stay-awake`;
    case 'logcat':
      return `adb logcat --pid=$(adb shell pidof -s ${safeTarget}) *:W`;
    default:
      return `adb devices -l`;
  }
}
