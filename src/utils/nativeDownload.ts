import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface SavedDownloadRecord {
  id: string;
  filename: string;
  mime: string;
  sizeBytes: number;
  createdAt: string;
  nativeUri?: string;
  savedLocation: string;
}

export interface DownloadToastEvent {
  id: string;
  status: 'saved' | 'error';
  filename: string;
  sizeBytes: number;
  message: string;
  nativeUri?: string;
  recordId?: string;
}

const DB_NAME = 'arsenal_downloads_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

type ToastListener = (event: DownloadToastEvent) => void;
type LibraryListener = () => void;

const toastListeners = new Set<ToastListener>();
const libraryListeners = new Set<LibraryListener>();

export function subscribeDownloadToasts(listener: ToastListener): () => void {
  toastListeners.add(listener);
  return () => toastListeners.delete(listener);
}

export function subscribeDownloadLibrary(listener: LibraryListener): () => void {
  libraryListeners.add(listener);
  return () => libraryListeners.delete(listener);
}

function emitToast(evt: DownloadToastEvent) {
  for (const fn of toastListeners) fn(evt);
}

function emitLibraryChange() {
  for (const fn of libraryListeners) fn();
}

export function sanitizeFilename(name: string): string {
  const trimmed = (name || 'arsenal-file.bin').trim();
  const base = trimmed.split(/[/\\]/).pop() || 'arsenal-file.bin';
  const cleaned = base
    .replace(/[<>:"|?*\x00-\x1f]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 120);
  return cleaned || 'arsenal-file.bin';
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  const CHUNK = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    let str = '';
    for (let j = 0; j < slice.length; j++) {
      str += String.fromCharCode(slice[j]);
    }
    parts.push(str);
  }
  return btoa(parts.join(''));
}

export function inferFilenameFromUrl(url: string, contentType = ''): string {
  try {
    const parsed = new URL(url.trim());
    const seg = parsed.pathname.split('/').filter(Boolean).pop();
    if (seg && seg.includes('.')) {
      return sanitizeFilename(decodeURIComponent(seg));
    }
  } catch {
    // fallback below
  }
  const lower = contentType.toLowerCase();
  let ext = 'bin';
  if (lower.includes('mp4')) ext = 'mp4';
  else if (lower.includes('webm')) ext = 'webm';
  else if (lower.includes('mpeg') || lower.includes('mp3')) ext = 'mp3';
  else if (lower.includes('wav')) ext = 'wav';
  else if (lower.includes('ogg')) ext = 'ogg';
  else if (lower.includes('pdf')) ext = 'pdf';
  else if (lower.includes('json')) ext = 'json';
  else if (lower.includes('zip') || lower.includes('android.package')) ext = 'apk';
  else if (lower.includes('png')) ext = 'png';
  else if (lower.includes('jpeg') || lower.includes('jpg')) ext = 'jpg';
  else if (lower.includes('text')) ext = 'txt';
  return `arsenal-media-${Date.now()}.${ext}`;
}

/**
 * Generates a real playable 16-bit PCM WAV audio file completely offline
 * so users can verify MediaVault direct download, audio playback, and native
 * Android/Windows file saving even without internet connectivity.
 */
export function generateSampleAudioWav(durationSec = 2): {
  bytes: Uint8Array;
  name: string;
  mime: string;
} {
  const sampleRate = 22050;
  const numChannels = 1;
  const bitsPerSample = 16;
  const clampedSec = Math.max(0.5, Math.min(10, durationSec));
  const numSamples = Math.floor(sampleRate * clampedSec);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Pleasant 3-note chord arpeggio (C5 -> E5 -> G5)
  const notes = [523.25, 659.25, 783.99];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.min(notes.length - 1, Math.floor((i / numSamples) * notes.length));
    const freq = notes[noteIdx];
    const env = Math.min(1, i / 400) * Math.min(1, (numSamples - i) / 1200);
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.35 * env;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  return {
    bytes: new Uint8Array(buffer),
    name: 'arsenal-offline-sample-audio.wav',
    mime: 'audio/wav',
  };
}

function openDownloadsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveRecordToDb(
  record: SavedDownloadRecord & { payload: ArrayBuffer }
): Promise<void> {
  const db = await openDownloadsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  emitLibraryChange();
}

export async function listDownloadLibrary(): Promise<SavedDownloadRecord[]> {
  const db = await openDownloadsDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const raw = (req.result || []) as (SavedDownloadRecord & { payload?: ArrayBuffer })[];
        const clean: SavedDownloadRecord[] = raw
          .map(({ id, filename, mime, sizeBytes, createdAt, nativeUri, savedLocation }) => ({
            id,
            filename,
            mime,
            sizeBytes,
            createdAt,
            nativeUri,
            savedLocation,
          }))
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        resolve(clean);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function getDownloadPayload(
  id: string
): Promise<(SavedDownloadRecord & { bytes: Uint8Array }) | null> {
  const db = await openDownloadsDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const item = req.result as (SavedDownloadRecord & { payload?: ArrayBuffer }) | undefined;
        if (!item || !item.payload) {
          resolve(null);
          return;
        }
        resolve({
          id: item.id,
          filename: item.filename,
          mime: item.mime,
          sizeBytes: item.sizeBytes,
          createdAt: item.createdAt,
          nativeUri: item.nativeUri,
          savedLocation: item.savedLocation,
          bytes: new Uint8Array(item.payload),
        });
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteFromDownloadLibrary(id: string): Promise<void> {
  const db = await openDownloadsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  emitLibraryChange();
}

export async function clearDownloadLibrary(): Promise<void> {
  const db = await openDownloadsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  emitLibraryChange();
}

export async function shareSavedFile(record: SavedDownloadRecord): Promise<void> {
  if (Capacitor.isNativePlatform() && record.nativeUri) {
    await Share.share({
      title: record.filename,
      text: `Saved from Arsenal (${record.filename})`,
      url: record.nativeUri,
      dialogTitle: `Open or Share ${record.filename}`,
    });
    return;
  }

  const full = await getDownloadPayload(record.id);
  if (!full) return;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([full.bytes.buffer as ArrayBuffer], full.filename, { type: full.mime });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: full.filename, files: [file] });
        return;
      }
    } catch {
      // Fall through to browser download
    }
  }

  triggerBrowserAnchorDownload(full.bytes, full.filename, full.mime);
}

function triggerBrowserAnchorDownload(bytes: Uint8Array, filename: string, mime: string) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Universal download handler for Android APK (Capacitor Filesystem + Share),
 * Windows Desktop (Electron), and Web PWA. Also persists every exported file
 * into Arsenal's local IndexedDB Downloads Library.
 */
export async function triggerUniversalDownload(
  input: Uint8Array | string,
  rawFilename: string,
  mime = 'application/octet-stream'
): Promise<SavedDownloadRecord> {
  const filename = sanitizeFilename(rawFilename);
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();

  let nativeUri: string | undefined;
  let savedLocation = 'Device Downloads & Arsenal Library';

  try {
    if (Capacitor.isNativePlatform()) {
      const base64Data = uint8ArrayToBase64(bytes);
      try {
        const res = await Filesystem.writeFile({
          path: `Arsenal/${filename}`,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true,
        });
        nativeUri = res.uri;
        savedLocation = `Documents/Arsenal/${filename}`;
      } catch {
        const fallback = await Filesystem.writeFile({
          path: `Arsenal/${filename}`,
          data: base64Data,
          directory: Directory.Cache,
          recursive: true,
        });
        nativeUri = fallback.uri;
        savedLocation = `App Cache (${filename}) — Tap Share to Save`;
      }
    } else {
      triggerBrowserAnchorDownload(bytes, filename, mime);
    }

    const record: SavedDownloadRecord = {
      id,
      filename,
      mime,
      sizeBytes: bytes.byteLength,
      createdAt,
      nativeUri,
      savedLocation,
    };

    await saveRecordToDb({
      ...record,
      payload: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    });

    emitToast({
      id,
      status: 'saved',
      filename,
      sizeBytes: bytes.byteLength,
      message: Capacitor.isNativePlatform()
        ? `Saved to ${savedLocation}`
        : `Downloaded & saved in Arsenal Library`,
      nativeUri,
      recordId: id,
    });

    return record;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save file on device.';
    emitToast({
      id,
      status: 'error',
      filename,
      sizeBytes: bytes.byteLength,
      message: msg,
    });
    throw err;
  }
}
