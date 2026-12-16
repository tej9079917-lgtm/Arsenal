import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FolderDown,
  X,
  Share2,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Music,
  Film,
  FileCode2,
  PackageCheck,
  Download,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  clearDownloadLibrary,
  deleteFromDownloadLibrary,
  generateSampleAudioWav,
  getDownloadPayload,
  listDownloadLibrary,
  shareSavedFile,
  subscribeDownloadLibrary,
  subscribeDownloadToasts,
  triggerUniversalDownload,
  type DownloadToastEvent,
  type SavedDownloadRecord,
} from '../utils/nativeDownload';
import { generateSamplePdf } from '../utils/pdfEngine';
import { formatBytes } from '../utils/cleaner';

const BUNDLED_ENGINES = [
  {
    name: 'ForgePDF Binary Engine (pdf-lib)',
    scope: 'Merge, split, rotate, watermark, sign, paginate, repair & inspect PDFs offline',
  },
  {
    name: 'MediaVault Direct Fetcher & Player',
    scope: 'Direct HTTP/HTTPS media downloads with streaming progress, built-in player & yt-dlp scripts',
  },
  {
    name: 'Native Android Filesystem & Share Bridge',
    scope: 'Writes real files to Android Documents/Arsenal and invokes native Android Share / Open sheet',
  },
  {
    name: 'Binary APK & ZIP Central Directory Parser',
    scope: 'Inspects AndroidManifest.xml, DEX files, CPU ABIs, signatures & SHA-256 hashes locally',
  },
  {
    name: 'Web Crypto AES-256-GCM & WireGuard Keygen',
    scope: 'PBKDF2 100k encryption vault, CSPRNG passwords, SHA-256/512 hashing & RFC 7748 VPN keys',
  },
  {
    name: '12-Language Offline Code Runner & SQL Engine',
    scope: 'JavaScript, TypeScript, Python, SQL, HTML/CSS, C, C++, Java, Rust, Go, C# & Bash',
  },
  {
    name: 'Arsenal Office Mini (Word · Excel · PPT)',
    scope: 'Formula spreadsheet engine (=SUM, =IF), rich .doc/.html writer & fullscreen slide presenter',
  },
  {
    name: 'Offline AI Hub & Residue Cleaner',
    scope: 'Local model cache manager, WebGPU/RAM check & Windows/Android hidden folder cleaner',
  },
];

function getFileIcon(mime: string) {
  if (mime.startsWith('audio/')) return Music;
  if (mime.startsWith('video/')) return Film;
  if (mime.includes('pdf')) return FileText;
  return FileCode2;
}

interface DownloadsModalProps {
  open: boolean;
  onClose: () => void;
}

export const DownloadsManagerModal: React.FC<DownloadsModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'files' | 'engines'>('files');
  const [files, setFiles] = useState<SavedDownloadRecord[]>([]);
  const [previewItem, setPreviewItem] = useState<{
    record: SavedDownloadRecord;
    blobUrl?: string;
    textContent?: string;
  } | null>(null);
  const [installingPack, setInstallingPack] = useState(false);

  const refreshFiles = async () => {
    const items = await listDownloadLibrary();
    setFiles(items);
  };

  useEffect(() => {
    if (!open) return;
    void refreshFiles();
    return subscribeDownloadLibrary(() => {
      void refreshFiles();
    });
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewItem?.blobUrl) URL.revokeObjectURL(previewItem.blobUrl);
    };
  }, [previewItem]);

  if (!open || typeof document === 'undefined') return null;

  const handlePreview = async (record: SavedDownloadRecord) => {
    if (previewItem?.blobUrl) URL.revokeObjectURL(previewItem.blobUrl);
    const full = await getDownloadPayload(record.id);
    if (!full) return;

    const isText =
      record.mime.startsWith('text/') ||
      record.mime.includes('json') ||
      record.mime.includes('svg') ||
      /\.(txt|conf|ovpn|sh|bat|ps1|csv|json|md|js|ts|py|sql)$/i.test(record.filename);

    if (isText) {
      const text = new TextDecoder().decode(full.bytes).slice(0, 12000);
      setPreviewItem({ record, textContent: text });
      return;
    }

    const blob = new Blob([full.bytes.buffer as ArrayBuffer], { type: record.mime });
    const blobUrl = URL.createObjectURL(blob);
    setPreviewItem({ record, blobUrl });
  };

  const handleInstallStarterPack = async () => {
    setInstallingPack(true);
    try {
      const pdf = await generateSamplePdf();
      await triggerUniversalDownload(pdf.bytes, pdf.name, 'application/pdf');
      const wav = generateSampleAudioWav(2);
      await triggerUniversalDownload(wav.bytes, wav.name, wav.mime);
      setTab('files');
    } finally {
      setInstallingPack(false);
    }
  };

  const totalBytes = files.reduce((s, f) => s + f.sizeBytes, 0);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arsenal Downloads & Installed Engines"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Downloads Library & Bundled Engines
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {files.length} saved file{files.length === 1 ? '' : 's'} ({formatBytes(totalBytes)}) ·{' '}
              {Capacitor.isNativePlatform()
                ? 'Native Android Documents/Arsenal Bridge Active'
                : 'Local Offline Storage & Browser Download Active'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close downloads manager"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="inline-flex p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('files')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                tab === 'files'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Saved Files ({files.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('engines')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                tab === 'engines'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Bundled Engines ({BUNDLED_ENGINES.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallStarterPack}
              disabled={installingPack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {installingPack ? 'Saving...' : 'Install Sample PDF & Audio Pack'}
            </button>
            {tab === 'files' && files.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await clearDownloadLibrary();
                  setPreviewItem(null);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'files' && (
            <>
              {previewItem && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-slate-50 dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      Preview: {previewItem.record.filename}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(null)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      Close Preview
                    </button>
                  </div>
                  {previewItem.textContent !== undefined && (
                    <pre className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-56 whitespace-pre-wrap">
                      {previewItem.textContent}
                    </pre>
                  )}
                  {previewItem.blobUrl && previewItem.record.mime.startsWith('audio/') && (
                    <audio controls src={previewItem.blobUrl} className="w-full" />
                  )}
                  {previewItem.blobUrl && previewItem.record.mime.startsWith('video/') && (
                    <video controls src={previewItem.blobUrl} className="w-full max-h-64 rounded-lg bg-black" />
                  )}
                  {previewItem.blobUrl && previewItem.record.mime.includes('pdf') && (
                    <iframe
                      title={previewItem.record.filename}
                      src={previewItem.blobUrl}
                      className="w-full h-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
                    />
                  )}
                  {previewItem.blobUrl &&
                    !previewItem.record.mime.startsWith('audio/') &&
                    !previewItem.record.mime.startsWith('video/') &&
                    !previewItem.record.mime.includes('pdf') && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Binary file ready ({formatBytes(previewItem.record.sizeBytes)}). Tap Share /
                        Save to open it in an external app.
                      </p>
                    )}
                </div>
              )}

              {files.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                  <FolderDown className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    No downloaded files saved yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Every PDF, media download, Word/Excel/PPT export, VPN config, or script you
                    download across Arsenal is stored here and saved to your device.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {files.map((item) => {
                    const Icon = getFileIcon(item.mime);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 bg-white dark:bg-[#121826] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {item.filename}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                              {formatBytes(item.sizeBytes)} · {item.savedLocation}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handlePreview(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => void shareSavedFile(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            {Capacitor.isNativePlatform() ? 'Share / Open' : 'Save'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.filename}`}
                            onClick={async () => {
                              await deleteFromDownloadLibrary(item.id);
                              if (previewItem?.record.id === item.id) setPreviewItem(null);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'engines' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {BUNDLED_ENGINES.map((eng) => (
                <div
                  key={eng.name}
                  className="p-3.5 bg-white dark:bg-[#121826] flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {eng.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{eng.scope}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                    <PackageCheck className="w-3.5 h-3.5" />
                    Installed
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export const DownloadsHeaderButton: React.FC<{ onOpen: () => void }> = ({ onOpen }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      void listDownloadLibrary().then((items) => setCount(items.length));
    };
    sync();
    return subscribeDownloadLibrary(sync);
  }, []);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open Downloads Library"
      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap transition-colors"
    >
      <FolderDown className="w-3.5 h-3.5" />
      <span>Downloads{count > 0 ? ` (${count})` : ''}</span>
    </button>
  );
};

export const DownloadToastHost: React.FC<{ onOpenLibrary: () => void }> = ({ onOpenLibrary }) => {
  const [toast, setToast] = useState<DownloadToastEvent | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsub = subscribeDownloadToasts((evt) => {
      setToast(evt);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 6500);
    });
    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!toast || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-5 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 shadow-2xl p-3.5 space-y-2.5"
    >
      <div className="flex items-start gap-2.5">
        {toast.status === 'saved' ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate">{toast.filename}</p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {toast.message} ({formatBytes(toast.sizeBytes)})
          </p>
        </div>
        <button
          type="button"
          aria-label="Dismiss download notification"
          onClick={() => setToast(null)}
          className="text-slate-400 hover:text-white p-0.5"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {toast.status === 'saved' && (
        <div className="flex items-center gap-2 pl-6">
          {toast.recordId && (
            <button
              type="button"
              onClick={() =>
                void shareSavedFile({
                  id: toast.recordId!,
                  filename: toast.filename,
                  mime: 'application/octet-stream',
                  sizeBytes: toast.sizeBytes,
                  createdAt: new Date().toISOString(),
                  nativeUri: toast.nativeUri,
                  savedLocation: toast.message,
                })
              }
              className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
            >
              {Capacitor.isNativePlatform() ? 'Share / Open File' : 'Save Copy'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setToast(null);
              onOpenLibrary();
            }}
            className="px-2.5 py-1 rounded-md bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
          >
            Open Library
          </button>
        </div>
      )}
    </div>,
    document.body
  );
};
