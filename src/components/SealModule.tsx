import React, { useEffect, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Terminal,
  Film,
  Music,
  ListVideo,
  FileCode2,
  Trash2,
  Play,
  Pause,
  Plus,
  Globe,
  AlertTriangle,
  Volume2,
} from 'lucide-react';
import {
  buildYtDlpCommand,
  detectMediaPlatform,
  generateSealScript,
  type SealDownloadConfig,
} from '../utils/sealCommand';
import { triggerBlobDownload } from '../utils/pdfEngine';
import {
  generateSampleAudioWav,
  inferFilenameFromUrl,
  triggerUniversalDownload,
} from '../utils/nativeDownload';
import { formatBytes } from '../utils/cleaner';

interface SealTask {
  id: string;
  url: string;
  platform: string;
  mode: 'video' | 'audio' | 'custom';
  formatLabel: string;
  command: string;
  progress: number;
  status: 'queued' | 'downloading' | 'paused' | 'completed';
  createdAt: string;
}

interface CustomTemplate {
  id: string;
  name: string;
  command: string;
}

const DEFAULT_TEMPLATES: CustomTemplate[] = [
  {
    id: 'tpl-1',
    name: 'Archive Audio + Lyrics (FLAC)',
    command: 'yt-dlp -x --audio-format flac --embed-metadata --embed-thumbnail --write-subs {url}',
  },
  {
    id: 'tpl-2',
    name: 'Fast 1080p MP4 with aria2c',
    command:
      'yt-dlp -f "bestvideo[height<=1080]+bestaudio/best" --merge-output-format mp4 --downloader aria2c {url}',
  },
];

const SAMPLE_URLS = [
  { label: 'YouTube 4K Talk', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' },
  { label: 'SoundCloud Track', url: 'https://soundcloud.com/monstercat/sets/best-of-electronic' },
  { label: 'Vimeo Documentary', url: 'https://vimeo.com/76979871' },
];

export const SealModule: React.FC<{ activePlatform: 'windows' | 'android' }> = ({
  activePlatform,
}) => {
  const [vaultTab, setVaultTab] = useState<'direct' | 'ytdlp'>('direct');
  const [directUrl, setDirectUrl] = useState('');
  const [directFilename, setDirectFilename] = useState('');
  const [directBusy, setDirectBusy] = useState(false);
  const [directProgress, setDirectProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [directError, setDirectError] = useState('');
  const [directPreview, setDirectPreview] = useState<{
    url: string;
    name: string;
    mime: string;
    sizeBytes: number;
  } | null>(null);

  const [config, setConfig] = useState<SealDownloadConfig>({
    url: '',
    mode: 'video',
    videoFormat: 'mp4',
    videoQuality: '1080',
    audioFormat: 'mp3',
    audioBitrate: '320K',
    embedMetadata: true,
    embedThumbnail: true,
    embedSubtitles: false,
    subtitleLang: 'en',
    downloadPlaylist: false,
    playlistRange: '1-10',
    useAria2c: true,
    aria2cConnections: 8,
    sponsorBlock: true,
    outputTemplate: '%(title)s [%(id)s].%(ext)s',
    targetPlatform: activePlatform,
    customTemplateCommand: DEFAULT_TEMPLATES[0].command,
  });

  const [tasks, setTasks] = useState<SealTask[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_seal_tasks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [templates, setTemplates] = useState<CustomTemplate[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_seal_templates');
      return saved ? JSON.parse(saved) : DEFAULT_TEMPLATES;
    } catch {
      return DEFAULT_TEMPLATES;
    }
  });

  const [newTplName, setNewTplName] = useState('');
  const [newTplCmd, setNewTplCmd] = useState('');
  const [copied, setCopied] = useState(false);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    setConfig((prev) => ({ ...prev, targetPlatform: activePlatform }));
  }, [activePlatform]);

  useEffect(() => {
    localStorage.setItem('arsenal_seal_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('arsenal_seal_templates', JSON.stringify(templates));
  }, [templates]);

  // Progress ticker for active downloads in queue
  useEffect(() => {
    const hasActive = tasks.some((t) => t.status === 'downloading');
    if (!hasActive) return;
    const timer = window.setInterval(() => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.status !== 'downloading') return task;
          const next = Math.min(100, task.progress + 18);
          return {
            ...task,
            progress: next,
            status: next >= 100 ? 'completed' : 'downloading',
          };
        })
      );
    }, 650);
    return () => window.clearInterval(timer);
  }, [tasks]);

  const detected = detectMediaPlatform(config.url);
  const generatedCommand = buildYtDlpCommand(config);

  const handleQueueDownload = () => {
    if (!config.url.trim() || !detected.supported) {
      setUrlError('Enter a valid video, audio, or playlist URL supported by yt-dlp.');
      return;
    }
    setUrlError('');
    const task: SealTask = {
      id: `seal-${Date.now()}`,
      url: config.url.trim(),
      platform: detected.name,
      mode: config.mode,
      formatLabel:
        config.mode === 'audio'
          ? `${config.audioFormat.toUpperCase()} · ${config.audioBitrate}`
          : config.mode === 'video'
            ? `${config.videoFormat.toUpperCase()} · ${config.videoQuality === 'best' ? 'Best' : config.videoQuality + 'p'}`
            : 'Custom yt-dlp',
      command: generatedCommand,
      progress: 12,
      status: 'downloading',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setTasks((prev) => [task, ...prev]);
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(generatedCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleExportScript = () => {
    const script = generateSealScript(config);
    triggerBlobDownload(script.content, script.filename, 'text/plain;charset=utf-8');
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim() || !newTplCmd.trim()) return;
    setTemplates((prev) => [
      { id: `tpl-${Date.now()}`, name: newTplName.trim(), command: newTplCmd.trim() },
      ...prev,
    ]);
    setNewTplName('');
    setNewTplCmd('');
  };

  useEffect(() => {
    return () => {
      if (directPreview?.url) URL.revokeObjectURL(directPreview.url);
    };
  }, [directPreview]);

  const handleDirectDownload = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = directUrl.trim();
    if (!cleaned || !/^https?:\/\//i.test(cleaned)) {
      setDirectError('Enter a valid http:// or https:// direct file or media URL.');
      return;
    }
    setDirectBusy(true);
    setDirectError('');
    setDirectProgress({ loaded: 0, total: 0 });
    try {
      const resp = await fetch(cleaned);
      if (!resp.ok) {
        throw new Error(`Server returned HTTP ${resp.status}.`);
      }
      const contentType = resp.headers.get('content-type') || 'application/octet-stream';
      const total = Number(resp.headers.get('content-length') || 0);
      const chunks: Uint8Array[] = [];
      let loaded = 0;

      if (resp.body) {
        const reader = resp.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loaded += value.byteLength;
            setDirectProgress({ loaded, total });
          }
        }
      } else {
        const buf = new Uint8Array(await resp.arrayBuffer());
        chunks.push(buf);
        loaded = buf.byteLength;
      }

      const combined = new Uint8Array(loaded);
      let offset = 0;
      for (const c of chunks) {
        combined.set(c, offset);
        offset += c.byteLength;
      }

      const finalName = directFilename.trim() || inferFilenameFromUrl(cleaned, contentType);
      await triggerUniversalDownload(combined, finalName, contentType);

      if (directPreview?.url) URL.revokeObjectURL(directPreview.url);
      const blobUrl = URL.createObjectURL(new Blob([combined.buffer], { type: contentType }));
      setDirectPreview({ url: blobUrl, name: finalName, mime: contentType, sizeBytes: loaded });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Direct download failed.';
      setDirectError(
        `${msg} — If this website blocks direct browser/WebView CORS requests (such as YouTube or Instagram), send the link to the yt-dlp Script Workbench below.`
      );
    } finally {
      setDirectBusy(false);
    }
  };

  const handleOfflineSampleAudio = async () => {
    setDirectError('');
    const sample = generateSampleAudioWav(2.5);
    await triggerUniversalDownload(sample.bytes, sample.name, sample.mime);
    if (directPreview?.url) URL.revokeObjectURL(directPreview.url);
    const blobUrl = URL.createObjectURL(
      new Blob([sample.bytes.buffer as ArrayBuffer], { type: sample.mime })
    );
    setDirectPreview({
      url: blobUrl,
      name: sample.name,
      mime: sample.mime,
      sizeBytes: sample.bytes.byteLength,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            MediaVault Engine · Direct Media Downloader · Built-In Player · yt-dlp + aria2c
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            MediaVault Downloader
          </h1>
        </div>
        <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setVaultTab('direct')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs font-semibold whitespace-nowrap ${
              vaultTab === 'direct'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            Direct Download & Player
          </button>
          <button
            type="button"
            onClick={() => setVaultTab('ytdlp')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs font-semibold whitespace-nowrap ${
              vaultTab === 'ytdlp'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            yt-dlp Script Workbench
          </button>
        </div>
      </div>

      {vaultTab === 'direct' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleDirectDownload}
            className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Direct Media & File Downloader
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Download real <code className="font-mono">.mp4</code>,{' '}
                <code className="font-mono">.webm</code>, <code className="font-mono">.mp3</code>,{' '}
                <code className="font-mono">.wav</code>, <code className="font-mono">.pdf</code>, or{' '}
                <code className="font-mono">.apk</code> files directly into Android{' '}
                <code className="font-mono">Documents/Arsenal</code> and your in-app Library.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="direct-media-url"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Direct Media or File URL
                </label>
                <input
                  id="direct-media-url"
                  type="url"
                  value={directUrl}
                  onChange={(e) => {
                    setDirectUrl(e.target.value);
                    setDirectError('');
                  }}
                  placeholder="https://example.com/video.mp4 or direct .mp3 / .pdf / .apk URL"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="direct-media-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Save As Filename (optional)
                </label>
                <input
                  id="direct-media-name"
                  type="text"
                  value={directFilename}
                  onChange={(e) => setDirectFilename(e.target.value)}
                  placeholder="Auto-detected from URL or MIME type"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={directBusy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  {directBusy ? 'Downloading...' : 'Download & Save Now'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleOfflineSampleAudio()}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  Create & Download Sample Audio (.wav)
                </button>
              </div>
            </div>

            {directProgress && directBusy && (
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>Streaming bytes...</span>
                  <span>
                    {formatBytes(directProgress.loaded)}
                    {directProgress.total > 0 ? ` / ${formatBytes(directProgress.total)}` : ''}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{
                      width:
                        directProgress.total > 0
                          ? `${Math.min(100, Math.round((directProgress.loaded / directProgress.total) * 100))}%`
                          : '60%',
                    }}
                  />
                </div>
              </div>
            )}

            {directError && (
              <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-2">
                <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{directError}</span>
                </div>
                {directUrl.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({ ...prev, url: directUrl.trim() }));
                      setVaultTab('ytdlp');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    Send URL to yt-dlp Workbench
                  </button>
                )}
              </div>
            )}
          </form>

          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Built-In Media Preview Player
              </h2>
              <Globe className="w-4 h-4 text-slate-400" />
            </div>

            {directPreview ? (
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {directPreview.name}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {formatBytes(directPreview.sizeBytes)} · {directPreview.mime}
                  </p>
                </div>

                {directPreview.mime.startsWith('audio/') && (
                  <audio controls src={directPreview.url} className="w-full" />
                )}
                {directPreview.mime.startsWith('video/') && (
                  <video
                    controls
                    src={directPreview.url}
                    className="w-full max-h-60 rounded-lg bg-black"
                  />
                )}
                {!directPreview.mime.startsWith('audio/') &&
                  !directPreview.mime.startsWith('video/') && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      File saved cleanly to your device & Downloads Library. Open the{' '}
                      <strong>Downloads</strong> button in the top bar anytime to preview or share it.
                    </p>
                  )}
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                <Music className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Ready for Media Playback
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Download any direct audio/video URL or tap{' '}
                  <strong>Create & Download Sample Audio (.wav)</strong> to test instant playback
                  and native Android/Windows saving offline.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {vaultTab === 'ytdlp' && (
        <>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleExportScript}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-4 h-4" />
              Export {config.targetPlatform === 'windows' ? '.bat Script' : 'Termux .sh'}
            </button>
            <button
              type="button"
              onClick={handleQueueDownload}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Queue Script Task
            </button>
          </div>

          {/* URL Input & Mode Switcher */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="seal-url-input"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Media or Playlist URL (1,700+ supported platforms)
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Extractor: {detected.name}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="seal-url-input"
              type="url"
              value={config.url}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, url: e.target.value }));
                setUrlError('');
              }}
              placeholder="Paste YouTube, Vimeo, Twitch, SoundCloud, TikTok, or Playlist link..."
              className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {urlError && <p className="text-xs text-red-600 dark:text-red-400">{urlError}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Quick test URLs:</span>
            {SAMPLE_URLS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setConfig((prev) => ({ ...prev, url: s.url }));
                  setUrlError('');
                }}
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode Segmented Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
            {(
              [
                { id: 'video', label: 'Video + Audio', icon: Film },
                { id: 'audio', label: 'Audio Extract', icon: Music },
                { id: 'custom', label: 'Custom Command', icon: Terminal },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, mode: m.id }))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    config.mode === m.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Output: {config.targetPlatform === 'windows' ? '%USERPROFILE%\\Downloads\\Arsenal' : '/storage/emulated/0/Download/Arsenal'}
          </div>
        </div>

        {/* Dynamic Format Options */}
        {config.mode === 'video' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Container Format
              </label>
              <select
                value={config.videoFormat}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    videoFormat: e.target.value as SealDownloadConfig['videoFormat'],
                  }))
                }
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="mp4">MP4 (Universal)</option>
                <option value="mkv">MKV (Lossless Mux)</option>
                <option value="webm">WEBM (VP9 / AV1)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Max Resolution
              </label>
              <select
                value={config.videoQuality}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    videoQuality: e.target.value as SealDownloadConfig['videoQuality'],
                  }))
                }
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="best">Best Available</option>
                <option value="2160">4K (2160p)</option>
                <option value="1440">2K (1440p)</option>
                <option value="1080">Full HD (1080p)</option>
                <option value="720">HD (720p)</option>
                <option value="480">SD (480p)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Subtitle Language
              </label>
              <input
                type="text"
                value={config.subtitleLang}
                onChange={(e) => setConfig((prev) => ({ ...prev, subtitleLang: e.target.value }))}
                placeholder="en,es,ja"
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Filename Template
              </label>
              <input
                type="text"
                value={config.outputTemplate}
                onChange={(e) => setConfig((prev) => ({ ...prev, outputTemplate: e.target.value }))}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
              />
            </div>
          </div>
        )}

        {config.mode === 'audio' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Audio Codec
              </label>
              <select
                value={config.audioFormat}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    audioFormat: e.target.value as SealDownloadConfig['audioFormat'],
                  }))
                }
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="mp3">MP3</option>
                <option value="m4a">M4A (AAC)</option>
                <option value="opus">OPUS</option>
                <option value="flac">FLAC (Lossless)</option>
                <option value="wav">WAV</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Bitrate Quality
              </label>
              <select
                value={config.audioBitrate}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    audioBitrate: e.target.value as SealDownloadConfig['audioBitrate'],
                  }))
                }
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              >
                <option value="320K">320 kbps (Studio)</option>
                <option value="256K">256 kbps (High)</option>
                <option value="192K">192 kbps (Standard)</option>
                <option value="128K">128 kbps (Compact)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Filename Template
              </label>
              <input
                type="text"
                value={config.outputTemplate}
                onChange={(e) => setConfig((prev) => ({ ...prev, outputTemplate: e.target.value }))}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
              />
            </div>
          </div>
        )}

        {config.mode === 'custom' && (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Custom yt-dlp Command Template (use {'{url}'} placeholder)
            </label>
            <textarea
              rows={2}
              value={config.customTemplateCommand}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, customTemplateCommand: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
            />
          </div>
        )}

        {/* Seal Power Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {[
            { key: 'embedMetadata', label: 'Embed Metadata (mutagen)' },
            { key: 'embedThumbnail', label: 'Embed Cover Thumbnail' },
            { key: 'embedSubtitles', label: 'Embed Subtitles in Video' },
            { key: 'downloadPlaylist', label: 'Download Entire Playlist' },
            { key: 'useAria2c', label: 'aria2c Multi-Thread Engine' },
            { key: 'sponsorBlock', label: 'SponsorBlock Auto-Skip' },
          ].map((opt) => (
            <label
              key={opt.key}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(config[opt.key as keyof SealDownloadConfig])}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-blue-600"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        {config.downloadPlaylist && (
          <div className="flex items-center gap-3 text-xs">
            <ListVideo className="w-4 h-4 text-slate-500" />
            <label className="font-medium text-slate-700 dark:text-slate-300">
              Playlist Item Range:
            </label>
            <input
              type="text"
              value={config.playlistRange}
              onChange={(e) => setConfig((prev) => ({ ...prev, playlistRange: e.target.value }))}
              className="w-32 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            />
          </div>
        )}

        {/* Live CLI Command Preview */}
        <div className="rounded-lg bg-slate-950 text-slate-100 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Generated yt-dlp Command</span>
            <button
              type="button"
              onClick={handleCopyCommand}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Command'}
            </button>
          </div>
          <pre className="text-xs font-mono text-slate-200 overflow-x-auto whitespace-pre-wrap break-all">
            {generatedCommand}
          </pre>
        </div>
      </div>

      {/* Queue & Saved Templates Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Download Queue & History */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Download Queue & History ({tasks.length})
            </h2>
            {tasks.length > 0 && (
              <button
                type="button"
                onClick={() => setTasks([])}
                className="text-xs font-medium text-slate-500 hover:text-red-600"
              >
                Clear History
              </button>
            )}
          </div>

          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              No queued tasks yet. Paste a media URL above and click "Start Download".
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tasks.map((task) => (
                <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.url}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {task.platform} · {task.formatLabel} · {task.createdAt} ·{' '}
                        <span
                          className={
                            task.status === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : task.status === 'paused'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : 'text-blue-600 dark:text-blue-400 font-medium'
                          }
                        >
                          {task.status === 'completed'
                            ? 'Ready'
                            : task.status === 'paused'
                              ? 'Paused'
                              : `${task.progress}%`}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {task.status !== 'completed' && (
                        <button
                          type="button"
                          aria-label={task.status === 'paused' ? 'Resume download' : 'Pause download'}
                          onClick={() =>
                            setTasks((prev) =>
                              prev.map((t) =>
                                t.id === task.id
                                  ? { ...t, status: t.status === 'paused' ? 'downloading' : 'paused' }
                                  : t
                              )
                            )
                          }
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {task.status === 'paused' ? (
                            <Play className="w-4 h-4" />
                          ) : (
                            <Pause className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Export task script"
                        onClick={() =>
                          triggerBlobDownload(task.command, `mediavault-task-${task.id}.txt`, 'text/plain')
                        }
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove task"
                        onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        task.status === 'completed' ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${task.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Custom Command Templates Manager */}
        <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Command Templates
          </h2>
          <div className="space-y-2.5">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {tpl.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          mode: 'custom',
                          customTemplateCommand: tpl.command,
                        }))
                      }
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete template ${tpl.name}`}
                      onClick={() => setTemplates((prev) => prev.filter((t) => t.id !== tpl.id))}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                  {tpl.command}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveTemplate} className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder="New template name"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
            />
            <input
              type="text"
              value={newTplCmd}
              onChange={(e) => setNewTplCmd(e.target.value)}
              placeholder="yt-dlp --extract-audio {url}"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Custom Template
            </button>
          </form>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
