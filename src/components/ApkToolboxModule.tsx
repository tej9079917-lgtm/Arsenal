import React, { useMemo, useRef, useState } from 'react';
import {
  PackageSearch,
  Terminal,
  ShieldAlert,
  Upload,
  FileArchive,
  Copy,
  Check,
  Download,
  AlertTriangle,
  Info,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  ANDROID_PERMISSION_AUDIT,
  buildAdbCommand,
  buildSampleApkBytes,
  inspectApkBytes,
  type ApkInspectionReport,
} from '../utils/apkInspector';
import { formatBytes } from '../utils/cleaner';
import { triggerBlobDownload } from '../utils/pdfEngine';

const ADB_ACTIONS = [
  {
    id: 'install',
    label: 'Install / Downgrade APK',
    hint: 'Path or filename (e.g., Arsenal-v1.0.0.apk)',
    defaultTarget: 'Arsenal-v1.0.0-android-universal.apk',
  },
  {
    id: 'install-multiple',
    label: 'Install Split APKs (AAB)',
    hint: 'Installs base.apk + ABI & locale splits',
    defaultTarget: 'base.apk',
  },
  {
    id: 'extract',
    label: 'Extract Installed APK',
    hint: 'Android package ID (e.g., com.arsenal.suite)',
    defaultTarget: 'com.arsenal.suite',
  },
  {
    id: 'debloat',
    label: 'Safe User-0 Debloat',
    hint: 'Removes bloatware for user 0 without root',
    defaultTarget: 'com.vendor.bloatware',
  },
  {
    id: 'restore',
    label: 'Restore Debloated App',
    hint: 'Re-enables previously uninstalled system package',
    defaultTarget: 'com.vendor.bloatware',
  },
  {
    id: 'wireless',
    label: 'Wireless ADB Pair & Connect',
    hint: 'Device IP:port from Android Developer Options',
    defaultTarget: '192.168.1.42:5555',
  },
  {
    id: 'scrcpy',
    label: 'Mirror Screen (scrcpy 60fps)',
    hint: 'Low-latency Android display mirroring on Windows',
    defaultTarget: 'default',
  },
  {
    id: 'logcat',
    label: 'Live App Logcat (Warnings+)',
    hint: 'Package ID to stream crash & warning logs',
    defaultTarget: 'com.arsenal.suite',
  },
] as const;

export const ApkToolboxModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'inspector' | 'adb' | 'permissions'>('inspector');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // APK Inspector state
  const [report, setReport] = useState<ApkInspectionReport | null>(null);
  const [inspectError, setInspectError] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [entryFilter, setEntryFilter] = useState('');
  const [copiedId, setCopiedId] = useState('');

  // ADB Workbench state
  const [adbAction, setAdbAction] = useState<string>('install');
  const [adbTarget, setAdbTarget] = useState<string>('Arsenal-v1.0.0-android-universal.apk');

  // Permission Auditor state
  const [permQuery, setPermQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const activeAdbMeta = useMemo(
    () => ADB_ACTIONS.find((a) => a.id === adbAction) ?? ADB_ACTIONS[0],
    [adbAction]
  );

  const generatedAdbCommand = useMemo(
    () => buildAdbCommand(adbAction, adbTarget),
    [adbAction, adbTarget]
  );

  const filteredEntries = useMemo(() => {
    if (!report) return [];
    const q = entryFilter.trim().toLowerCase();
    if (!q) return report.entries;
    return report.entries.filter((e) => e.name.toLowerCase().includes(q));
  }, [report, entryFilter]);

  const filteredPermissions = useMemo(() => {
    const q = permQuery.trim().toLowerCase();
    return ANDROID_PERMISSION_AUDIT.filter((item) => {
      if (riskFilter !== 'all' && item.risk !== riskFilter) return false;
      if (!q) return true;
      return (
        item.permission.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q)
      );
    });
  }, [permQuery, riskFilter]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      setCopiedId('');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInspecting(true);
    setInspectError('');
    try {
      const buffer = await file.arrayBuffer();
      const res = await inspectApkBytes(new Uint8Array(buffer), file.name);
      setReport(res);
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Unable to parse APK archive.');
      setReport(null);
    } finally {
      setInspecting(false);
      e.target.value = '';
    }
  };

  const handleGenerateSampleApk = async () => {
    setInspecting(true);
    setInspectError('');
    try {
      const sample = buildSampleApkBytes();
      const res = await inspectApkBytes(sample.bytes, sample.name);
      setReport(res);
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : 'Failed to build sample APK.');
    } finally {
      setInspecting(false);
    }
  };

  const handleExportReport = () => {
    if (!report) return;
    triggerBlobDownload(
      JSON.stringify(report, null, 2),
      `${report.fileName.replace(/\.[^.]+$/, '')}-inspection.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleExportAdbScript = (os: 'windows' | 'unix') => {
    if (os === 'windows') {
      const script = `@echo off\r\nREM Arsenal ADB Workbench Script\r\n${generatedAdbCommand}\r\npause\r\n`;
      triggerBlobDownload(script, `arsenal-adb-${adbAction}.bat`, 'text/plain;charset=utf-8');
    } else {
      const script = `#!/usr/bin/env bash\n# Arsenal ADB Workbench Script\nset -e\n${generatedAdbCommand}\n`;
      triggerBlobDownload(script, `arsenal-adb-${adbAction}.sh`, 'text/x-shellscript;charset=utf-8');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Local Binary APK Parser · ADB & scrcpy Workbench · Android Permission Auditor
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            APK Lab & Android Toolbox
          </h1>
        </div>

        <div className="inline-flex flex-wrap p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto gap-1">
          {(
            [
              { id: 'inspector', label: 'APK Inspector', icon: PackageSearch },
              { id: 'adb', label: 'ADB Workbench', icon: Terminal },
              { id: 'permissions', label: 'Permission Auditor', icon: ShieldAlert },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  subTab === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab 1: Binary APK / ZIP Inspector */}
      {subTab === 'inspector' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Inspect Any Local APK or ZIP Archive
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                Parses the ZIP Central Directory directly in memory to verify{' '}
                <code className="font-mono">AndroidManifest.xml</code>, DEX bytecode, native CPU
                ABIs, META-INF signing blocks, and Web Crypto SHA-256 checksums without uploading
                files.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".apk,.zip,.aab"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={inspecting}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Select .APK / .ZIP
              </button>
              <button
                type="button"
                onClick={handleGenerateSampleApk}
                disabled={inspecting}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <FileArchive className="w-4 h-4" />
                Generate Sample APK
              </button>
            </div>
          </div>

          {inspectError && (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{inspectError}</span>
            </div>
          )}

          {report ? (
            <div className="space-y-5">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Archive Package</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-1">
                    {report.fileName}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                    {formatBytes(report.fileSizeBytes)} · {report.entries.length} entries
                  </p>
                </div>

                <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Manifest & Bytecode</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-1.5">
                    {report.hasManifest ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        AndroidManifest.xml
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                        No Manifest Found
                      </>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                    {report.dexFiles.length} DEX file{report.dexFiles.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Native CPU ABIs</p>
                  <p className="text-sm font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 break-words">
                    {report.abis.length > 0 ? report.abis.join(' · ') : 'Pure DEX / Universal'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {report.abis.length} native lib target{report.abis.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Signing Block</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                    {report.signatureFiles.length > 0
                      ? `Signed (${report.signatureFiles.length} files)`
                      : 'Unsigned Archive'}
                  </p>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-1">
                    {report.signatureFiles.join(', ') || 'No META-INF cert'}
                  </p>
                </div>
              </div>

              {/* SHA-256 Verification Strip */}
              <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    SHA-256 Digest (Web Crypto)
                  </p>
                  <p className="text-xs font-mono text-slate-900 dark:text-slate-100 break-all mt-1 select-all">
                    {report.sha256}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText('apk-sha', report.sha256)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {copiedId === 'apk-sha' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === 'apk-sha' ? 'Copied' : 'Copy Hash'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                </div>
              </div>

              {/* ZIP Central Directory Entry Table */}
              <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Archive Entries ({filteredEntries.length} / {report.entries.length})
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={entryFilter}
                      onChange={(e) => setEntryFilter(e.target.value)}
                      placeholder="Filter entries (e.g. .so, .dex)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto max-h-[340px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 sticky top-0">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Entry Path</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Compressed</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Uncompressed</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredEntries.map((entry) => (
                        <tr
                          key={entry.name}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                        >
                          <td className="py-2 px-4 font-mono text-slate-800 dark:text-slate-200 break-all">
                            {entry.name}
                          </td>
                          <td className="py-2 px-4 font-mono text-right tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {formatBytes(entry.compressedSize)}
                          </td>
                          <td className="py-2 px-4 font-mono text-right tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {formatBytes(entry.uncompressedSize)}
                          </td>
                          <td className="py-2 px-4 font-mono text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {entry.compressionMethod === 0
                              ? 'STORE'
                              : entry.compressionMethod === 8
                                ? 'DEFLATE'
                                : `M-${entry.compressionMethod}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#121826] border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
              <PackageSearch className="w-9 h-9 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  No APK loaded yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Drop an Android <code className="font-mono">.apk</code> file from your computer or
                  click <strong className="text-slate-700 dark:text-slate-200">Generate Sample APK</strong>{' '}
                  to inspect a valid binary archive right away.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 2: ADB & scrcpy Workbench */}
      {subTab === 'adb' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Select Android Debug Bridge Action
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Build verified ADB and scrcpy commands for USB or Wireless Debugging on Windows and
                Linux.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ADB_ACTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAdbAction(item.id);
                    setAdbTarget(item.defaultTarget);
                  }}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    adbAction === item.id
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.hint}
                  </p>
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="adb-target-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Target Package ID, APK Path, or IP:Port
              </label>
              <input
                id="adb-target-input"
                type="text"
                value={adbTarget}
                onChange={(e) => setAdbTarget(e.target.value)}
                placeholder={activeAdbMeta.defaultTarget}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Generated Command
              </h2>
              <button
                type="button"
                onClick={() => copyText('adb-cmd', generatedAdbCommand)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600"
              >
                {copiedId === 'adb-cmd' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'adb-cmd' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs leading-6 overflow-x-auto whitespace-pre-wrap break-all">
              {generatedAdbCommand}
            </pre>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleExportAdbScript('windows')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Windows .bat
              </button>
              <button
                type="button"
                onClick={() => handleExportAdbScript('unix')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Linux / Termux .sh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Android Permission Auditor */}
      {subTab === 'permissions' && (
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={permQuery}
                onChange={(e) => setPermQuery(e.target.value)}
                placeholder="Search Android permissions (e.g., STORAGE, INSTALL)..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            </div>

            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto">
              {(['all', 'high', 'medium', 'low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setRiskFilter(lvl)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                    riskFilter === lvl
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredPermissions.map((item) => (
              <div
                key={item.permission}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 break-all">
                    {item.permission}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.explanation}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0">
                  {item.risk === 'high' && (
                    <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      High Risk
                    </span>
                  )}
                  {item.risk === 'medium' && (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <Info className="w-3.5 h-3.5" />
                      Medium Risk
                    </span>
                  )}
                  {item.risk === 'low' && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Low Risk
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
