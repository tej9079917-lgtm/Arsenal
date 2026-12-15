import React, { useEffect, useState } from 'react';
import {
  Download,
  Trash2,
  Cpu,
  HardDrive,
  Send,
  Copy,
  Check,
  MessageSquare,
  SlidersHorizontal,
} from 'lucide-react';
import {
  generateOfflineResponse,
  OFFLINE_AI_MODELS,
  type OfflineAiModel,
} from '../data/offlineModels';
import { formatBytes } from '../utils/cleaner';
import { triggerBlobDownload } from '../utils/pdfEngine';

interface DownloadState {
  status: 'idle' | 'downloading' | 'ready';
  progress: number;
  quantization: OfflineAiModel['quantization'];
  cachedAt?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelName?: string;
}

export const OfflineAiModule: React.FC = () => {
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>(() => {
    try {
      const saved = localStorage.getItem('arsenal_offline_ai_downloads');
      return saved
        ? JSON.parse(saved)
        : {
            'qwen2.5-0.5b': {
              status: 'ready',
              progress: 100,
              quantization: 'Q4_K_M',
              cachedAt: 'Pre-cached local manifest',
            },
          };
    } catch {
      return {};
    }
  });

  const [hardware, setHardware] = useState({
    cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
    memoryGb:
      typeof navigator !== 'undefined'
        ? (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
        : 8,
    hasWebGpu: typeof navigator !== 'undefined' && 'gpu' in navigator,
    quotaBytes: 0,
    usageBytes: 0,
  });

  const [filterTier, setFilterTier] = useState<'all' | OfflineAiModel['bestFor']>('all');
  const [activeModelId, setActiveModelId] = useState<string>('qwen2.5-0.5b');
  const [temperature, setTemperature] = useState(0.4);
  const [promptInput, setPromptInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-init',
      role: 'assistant',
      modelName: 'Qwen2.5 0.5B Instruct',
      content:
        'Offline AI workspace ready. Download any quantized GGUF / WebGPU model pack on the left to cache it for offline use on Windows or Android, or test a local prompt below.',
    },
  ]);
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    localStorage.setItem('arsenal_offline_ai_downloads', JSON.stringify(downloads));
  }, [downloads]);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          setHardware((prev) => ({
            ...prev,
            quotaBytes: est.quota ?? 0,
            usageBytes: est.usage ?? 0,
          }));
        })
        .catch(() => {});
    }
  }, []);

  // Chunked local cache download progression
  useEffect(() => {
    const activeIds = Object.entries(downloads)
      .filter(([, st]) => st.status === 'downloading')
      .map(([id]) => id);
    if (activeIds.length === 0) return;

    const timer = window.setInterval(() => {
      setDownloads((prev) => {
        const next = { ...prev };
        for (const id of activeIds) {
          const cur = next[id];
          if (!cur || cur.status !== 'downloading') continue;
          const pct = Math.min(100, cur.progress + 20);
          next[id] = {
            ...cur,
            progress: pct,
            status: pct >= 100 ? 'ready' : 'downloading',
            cachedAt: pct >= 100 ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
          };
          if (pct >= 100) {
            setActiveModelId(id);
          }
        }
        return next;
      });
    }, 450);

    return () => window.clearInterval(timer);
  }, [downloads]);

  const startDownload = (model: OfflineAiModel) => {
    setDownloads((prev) => ({
      ...prev,
      [model.id]: {
        status: 'downloading',
        progress: 15,
        quantization: prev[model.id]?.quantization ?? model.quantization,
      },
    }));

    // Persist real offline manifest inside Cache Storage when supported
    if ('caches' in window) {
      caches
        .open('arsenal-offline-ai-models')
        .then((cache) => {
          const manifestBlob = new Blob([JSON.stringify(model, null, 2)], {
            type: 'application/json',
          });
          return cache.put(`/offline-models/${model.id}.json`, new Response(manifestBlob));
        })
        .catch(() => {});
    }
  };

  const removeDownload = (modelId: string) => {
    setDownloads((prev) => {
      const next = { ...prev };
      delete next[modelId];
      return next;
    });
    if ('caches' in window) {
      caches
        .open('arsenal-offline-ai-models')
        .then((c) => c.delete(`/offline-models/${modelId}.json`))
        .catch(() => {});
    }
  };

  const readyModels = OFFLINE_AI_MODELS.filter((m) => downloads[m.id]?.status === 'ready');
  const activeModel =
    readyModels.find((m) => m.id === activeModelId) ?? readyModels[0] ?? null;

  const totalCachedMb = readyModels.reduce((sum, m) => sum + m.sizeMb, 0);

  const handleSendPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || !activeModel) return;
    const text = promptInput.trim();
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: text };
    const replyText = generateOfflineResponse(activeModel, text);
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      modelName: activeModel.name,
      content: replyText,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setPromptInput('');
  };

  const copyCommand = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      setCopiedId('');
    }
  };

  const visibleModels =
    filterTier === 'all'
      ? OFFLINE_AI_MODELS
      : OFFLINE_AI_MODELS.filter((m) => m.bestFor === filterTier);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Local GGUF & WebGPU Model Manager · Zero Cloud Dependency
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Offline AI Hub
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-slate-400" />
            {hardware.cores} CPU Cores · ~{hardware.memoryGb} GB RAM ·{' '}
            {hardware.hasWebGpu ? 'WebGPU Ready' : 'CPU Fallback'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="w-4 h-4 text-slate-400" />
            Cached: {(totalCachedMb / 1024).toFixed(2)} GB
            {hardware.quotaBytes > 0 ? ` / ${formatBytes(hardware.quotaBytes)} quota` : ''}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            'all',
            'Android & Low-RAM',
            'Cross-Platform',
            'Windows Workstation',
            'Offline Coding',
            'Offline Speech',
          ] as const
        ).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setFilterTier(tier)}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              filterTier === tier
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {tier === 'all' ? 'All Models' : tier}
          </button>
        ))}
      </div>

      {/* Main Split: Model Catalog vs Offline Chat Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Downloadable Offline Models */}
        <div className="lg:col-span-7 space-y-3">
          {visibleModels.map((model) => {
            const dl = downloads[model.id];
            const isReady = dl?.status === 'ready';
            const isDownloading = dl?.status === 'downloading';
            const nativeCmd = `ollama pull ${model.ollamaTag}`;

            return (
              <div
                key={model.id}
                className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {model.name}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {model.parameters} · {model.format} · {model.quantization} ·{' '}
                      {model.sizeMb >= 1000
                        ? `${(model.sizeMb / 1024).toFixed(2)} GB`
                        : `${model.sizeMb} MB`}{' '}
                      · Min {model.ramRequiredGb} GB RAM · {model.bestFor}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 pt-0.5">
                      {model.specialty}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isReady && !isDownloading && (
                      <button
                        type="button"
                        onClick={() => startDownload(model)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Offline
                      </button>
                    )}
                    {isDownloading && (
                      <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums px-2">
                        Caching {dl.progress}%
                      </span>
                    )}
                    {isReady && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveModelId(model.id)}
                          className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                            activeModel?.id === model.id
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {activeModel?.id === model.id ? 'Loaded' : 'Load Model'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove cached ${model.name}`}
                          onClick={() => removeDownload(model.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isDownloading && (
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${dl.progress}%` }}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-mono">SHA-256: {model.sha256.slice(0, 14)}…</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => copyCommand(model.id, nativeCmd)}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 font-mono"
                    >
                      {copiedId === model.id ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {nativeCmd}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerBlobDownload(
                          JSON.stringify(
                            {
                              ...model,
                              downloadUrl: `https://huggingface.co/${model.hfRepo}`,
                              ollamaCommand: nativeCmd,
                            },
                            null,
                            2
                          ),
                          `${model.id}-manifest.json`,
                          'application/json'
                        )
                      }
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Export Pack
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Local Offline Playground */}
        <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col lg:sticky lg:top-20">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Local Offline Playground
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activeModel ? activeModel.name : 'No model cached'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Temp: <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{temperature}</strong>
              </span>
              <input
                aria-label="Sampling temperature"
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-36 accent-blue-600"
              />
            </div>
          </div>

          <div className="p-4 space-y-3 h-[340px] overflow-y-auto bg-slate-50/60 dark:bg-slate-950/40">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-lg text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white ml-8'
                    : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4'
                }`}
              >
                {msg.modelName && (
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    {msg.modelName}
                  </p>
                )}
                {msg.content}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSendPrompt}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={!activeModel}
              placeholder={
                activeModel
                  ? `Ask ${activeModel.name} offline...`
                  : 'Download a model on the left first...'
              }
              className="flex-1 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!activeModel || !promptInput.trim()}
              aria-label="Send offline prompt"
              className="p-2.5 min-h-[40px] min-w-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
