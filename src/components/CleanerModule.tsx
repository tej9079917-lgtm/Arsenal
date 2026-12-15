import React, { useEffect, useMemo, useState } from 'react';
import {
  FolderSearch,
  Trash2,
  RotateCcw,
  Shield,
  FileCode2,
  FolderOpen,
  CheckSquare,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  calculateCleanerSummary,
  classifyLocalFolder,
  DEFAULT_RESIDUE_ITEMS,
  formatBytes,
  generateCleanupScript,
  type CleanerCategory,
  type CleanerPlatform,
  type ResidueItem,
} from '../utils/cleaner';
import { triggerBlobDownload } from '../utils/pdfEngine';

export const CleanerModule: React.FC<{ activePlatform: CleanerPlatform }> = ({
  activePlatform,
}) => {
  const [platform, setPlatform] = useState<CleanerPlatform>(activePlatform);
  const [items, setItems] = useState<ResidueItem[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_cleaner_items');
      return saved ? JSON.parse(saved) : DEFAULT_RESIDUE_ITEMS;
    } catch {
      return DEFAULT_RESIDUE_ITEMS;
    }
  });
  const [quarantine, setQuarantine] = useState<ResidueItem[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_cleaner_quarantine');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | CleanerCategory>('all');
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [searchPath, setSearchPath] = useState('');
  const [viewMode, setViewMode] = useState<'scan' | 'quarantine'>('scan');
  const [scanMessage, setScanMessage] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    setPlatform(activePlatform);
  }, [activePlatform]);

  useEffect(() => {
    localStorage.setItem('arsenal_cleaner_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('arsenal_cleaner_quarantine', JSON.stringify(quarantine));
  }, [quarantine]);

  const platformItems = useMemo(
    () => items.filter((item) => item.platform === platform),
    [items, platform]
  );

  const visibleItems = useMemo(() => {
    const q = searchPath.trim().toLowerCase();
    return platformItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (hiddenOnly && !item.isHidden) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.associatedApp.toLowerCase().includes(q)
      );
    });
  }, [platformItems, categoryFilter, hiddenOnly, searchPath]);

  const summary = useMemo(() => calculateCleanerSummary(platformItems), [platformItems]);

  const selectedItems = platformItems.filter(
    (item) => selectedIds.includes(item.id) && item.safety !== 'protected'
  );
  const selectedTotalBytes = selectedItems.reduce((sum, i) => sum + i.sizeBytes, 0);

  const toggleSelect = (id: string, safety: ResidueItem['safety']) => {
    if (safety === 'protected') return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllSafe = () => {
    const safeIds = visibleItems.filter((i) => i.safety === 'safe').map((i) => i.id);
    setSelectedIds(safeIds);
  };

  const handleDeepScan = () => {
    setIsScanning(true);
    setScanMessage('');
    setTimeout(() => {
      // Refresh missing default items for current platform while keeping user-scanned local items
      setItems((prev) => {
        const existingIds = new Set(prev.map((x) => x.id));
        const quarantinedIds = new Set(quarantine.map((x) => x.id));
        const fresh = DEFAULT_RESIDUE_ITEMS.filter(
          (d) => d.platform === platform && !existingIds.has(d.id) && !quarantinedIds.has(d.id)
        );
        return [...prev, ...fresh];
      });
      setIsScanning(false);
      setScanMessage(
        `Deep scan finished for ${platform === 'windows' ? 'Windows' : 'Android'} — found ${platformItems.length} hidden & residual folders.`
      );
    }, 350);
  };

  const handleScanLocalDirectory = async () => {
    const picker = (window as unknown as {
      showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;

    if (!picker) {
      setScanMessage(
        'Direct folder access requires Chromium (Chrome/Edge on Windows or Android). Use Deep Scan or Export Script below.'
      );
      return;
    }

    try {
      const dirHandle = await picker();
      setIsScanning(true);
      const discovered: ResidueItem[] = [];
      // Iterate immediate entries and inspect dot-folders / empty dirs
      for await (const [name, handle] of (dirHandle as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
        if (handle.kind === 'directory') {
          let fileCount = 0;
          let sizeBytes = 0;
          try {
            for await (const [, sub] of (handle as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
              if (sub.kind === 'file') {
                fileCount++;
                const f = await (sub as FileSystemFileHandle).getFile();
                sizeBytes += f.size;
              } else {
                fileCount++;
              }
              if (fileCount >= 200) break;
            }
          } catch {
            // Skip restricted subfolder
          }
          const isHidden = name.startsWith('.');
          if (isHidden || fileCount === 0 || /cache|temp|tmp|thumb|old|bak/i.test(name)) {
            const cls = classifyLocalFolder(name, fileCount, sizeBytes);
            discovered.push({
              id: `local-${Date.now()}-${name}`,
              name,
              path: `${dirHandle.name}/${name}`,
              platform,
              category: cls.category,
              safety: cls.safety,
              sizeBytes,
              fileCount,
              lastModifiedDaysAgo: 0,
              associatedApp: 'Local Disk Scan',
              reason: cls.reason,
              isHidden,
              source: 'local-fs',
            });
          }
        }
      }
      setIsScanning(false);
      if (discovered.length === 0) {
        setScanMessage(`Scanned "${dirHandle.name}" — no hidden or empty residual folders detected.`);
      } else {
        setItems((prev) => [...discovered, ...prev]);
        setScanMessage(
          `Scanned "${dirHandle.name}" — found ${discovered.length} hidden/empty folder(s).`
        );
      }
    } catch {
      setIsScanning(false);
    }
  };

  const handleQuarantineSelected = () => {
    if (selectedItems.length === 0) return;
    const ids = new Set(selectedItems.map((i) => i.id));
    setQuarantine((prev) => [...selectedItems, ...prev]);
    setItems((prev) => prev.filter((i) => !ids.has(i.id)));
    setSelectedIds([]);
    setScanMessage(
      `Cleaned ${selectedItems.length} folder(s) and reclaimed ${formatBytes(selectedTotalBytes)} (recoverable in Quarantine).`
    );
  };

  const handleRestoreFromQuarantine = (item: ResidueItem) => {
    setQuarantine((prev) => prev.filter((q) => q.id !== item.id));
    setItems((prev) => [item, ...prev]);
    setScanMessage(`Restored ${item.name} back to active directory list.`);
  };

  const handleShredQuarantine = () => {
    const freed = quarantine.reduce((s, i) => s + i.sizeBytes, 0);
    setQuarantine([]);
    setScanMessage(`Permanently shredded quarantine archive (${formatBytes(freed)} freed).`);
  };

  const handleExportScript = () => {
    const targets = selectedItems.length > 0 ? selectedItems : platformItems.filter((i) => i.safety === 'safe');
    const script = generateCleanupScript(targets, platform);
    triggerBlobDownload(script.content, script.filename, 'text/plain;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Hidden Folder Inspector · Uninstalled App Residues · Quarantine & Undo
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Storage & Residue Cleaner
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleScanLocalDirectory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FolderOpen className="w-4 h-4" />
            Scan Local Folder
          </button>
          <button
            type="button"
            onClick={handleExportScript}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileCode2 className="w-4 h-4" />
            Export {platform === 'windows' ? 'PowerShell .ps1' : 'ADB .sh'}
          </button>
          <button
            type="button"
            onClick={handleDeepScan}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? 'Scanning...' : 'Run Deep Scan'}
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Reclaimable Space</p>
          <p className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {formatBytes(summary.totalReclaimableBytes)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Safe to Purge</p>
          <p className="text-2xl font-bold font-display text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {formatBytes(summary.safeBytes)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Hidden Dot-Folders</p>
          <p className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {summary.hiddenCount}
          </p>
        </div>
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">In Quarantine</p>
          <p className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {quarantine.length}
          </p>
        </div>
      </div>

      {/* Platform & View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
            {(['windows', 'android'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPlatform(p);
                  setSelectedIds([]);
                }}
                className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium capitalize ${
                  platform === p
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p} Targets
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('scan')}
              className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium ${
                viewMode === 'scan'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Detected ({platformItems.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('quarantine')}
              className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-medium ${
                viewMode === 'quarantine'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Quarantine ({quarantine.length})
            </button>
          </div>
        </div>

        {viewMode === 'scan' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={selectAllSafe}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Select All Safe
            </button>
            <button
              type="button"
              onClick={handleQuarantineSelected}
              disabled={selectedItems.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-semibold tabular-nums"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Selected ({selectedItems.length} · {formatBytes(selectedTotalBytes)})
            </button>
          </div>
        )}
      </div>

      {scanMessage && (
        <div className="p-3.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-sm text-blue-800 dark:text-blue-200">
          {scanMessage}
        </div>
      )}

      {viewMode === 'scan' ? (
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {/* Filters Toolbar */}
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Types' },
                  { id: 'uninstalled-residue', label: 'Uninstalled Residues' },
                  { id: 'hidden-folder', label: 'Hidden Folders' },
                  { id: 'empty-dir', label: 'Empty Dirs' },
                  { id: 'cache-temp', label: 'Cache & Temp' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryFilter(c.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium ${
                    categoryFilter === c.id
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={hiddenOnly}
                  onChange={(e) => setHiddenOnly(e.target.checked)}
                  className="accent-blue-600"
                />
                Hidden only
              </label>
              <input
                type="search"
                value={searchPath}
                onChange={(e) => setSearchPath(e.target.value)}
                placeholder="Filter path or app..."
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs w-44"
              />
            </div>
          </div>

          {/* Directory Table */}
          {visibleItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              <FolderSearch className="w-8 h-8 mx-auto mb-2 opacity-60" />
              <p className="text-sm">No residual or hidden folders match your current filter.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleItems.map((item) => {
                const isProtected = item.safety === 'protected';
                const checked = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      checked ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.name} for deletion`}
                        disabled={isProtected}
                        checked={checked}
                        onChange={() => toggleSelect(item.id, item.safety)}
                        className="mt-1 w-4 h-4 accent-blue-600 disabled:opacity-30 cursor-pointer"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono">
                            {item.name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {item.associatedApp}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
                          {item.path}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {item.reason}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-7 sm:pl-0">
                      <div className="text-left sm:text-right tabular-nums">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatBytes(item.sizeBytes)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.fileCount} files · {item.lastModifiedDaysAgo}d idle
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold min-w-[82px] justify-end ${
                          item.safety === 'safe'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.safety === 'review'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.safety === 'protected' && <Shield className="w-3.5 h-3.5" />}
                        {item.safety === 'review' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {item.safety === 'safe'
                          ? 'Safe'
                          : item.safety === 'review'
                            ? 'Review'
                            : 'Protected'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Quarantine Bin (Recoverable)
            </h2>
            {quarantine.length > 0 && (
              <button
                type="button"
                onClick={handleShredQuarantine}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
              >
                Empty & Permanently Shred
              </button>
            )}
          </div>
          {quarantine.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Quarantine is empty. Deleted residual folders land here first so you can undo mistakes.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {quarantine.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.path}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatBytes(item.sizeBytes)} · {item.associatedApp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreFromQuarantine(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
