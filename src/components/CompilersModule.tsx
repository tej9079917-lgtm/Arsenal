import React, { useEffect, useState } from 'react';
import {
  Play,
  RotateCcw,
  Download,
  Copy,
  Check,
  Terminal,
  AlertTriangle,
  Plus,
  X,
  Table2,
  Globe,
} from 'lucide-react';
import {
  COMPILER_LANGUAGES,
  executeCode,
  type CompilerLanguage,
  type ExecutionResult,
} from '../utils/codeRunner';
import { triggerBlobDownload } from '../utils/pdfEngine';

interface ScratchFile {
  id: string;
  name: string;
  language: CompilerLanguage;
  code: string;
  flags: string;
}

const DEFAULT_FILES: ScratchFile[] = [
  {
    id: 'file-js',
    name: 'main.js',
    language: 'javascript',
    code: COMPILER_LANGUAGES.find((l) => l.id === 'javascript')!.template,
    flags: '--strict',
  },
  {
    id: 'file-py',
    name: 'fibonacci.py',
    language: 'python',
    code: COMPILER_LANGUAGES.find((l) => l.id === 'python')!.template,
    flags: '-O -u',
  },
  {
    id: 'file-sql',
    name: 'packages.sql',
    language: 'sql',
    code: COMPILER_LANGUAGES.find((l) => l.id === 'sql')!.template,
    flags: '--strict-types',
  },
];

export const CompilersModule: React.FC = () => {
  const [files, setFiles] = useState<ScratchFile[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_compiler_files');
      return saved ? JSON.parse(saved) : DEFAULT_FILES;
    } catch {
      return DEFAULT_FILES;
    }
  });
  const [activeFileId, setActiveFileId] = useState<string>(() => files[0]?.id ?? 'file-js');
  const [stdin, setStdin] = useState('');
  const [outputTab, setOutputTab] = useState<'console' | 'preview' | 'table' | 'problems'>('console');
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
  const langMeta = COMPILER_LANGUAGES.find((l) => l.id === activeFile.language)!;

  useEffect(() => {
    localStorage.setItem('arsenal_compiler_files', JSON.stringify(files));
  }, [files]);

  const updateActiveFile = (patch: Partial<ScratchFile>) => {
    setFiles((prev) => prev.map((f) => (f.id === activeFile.id ? { ...f, ...patch } : f)));
  };

  const handleSelectLanguage = (lang: CompilerLanguage) => {
    const meta = COMPILER_LANGUAGES.find((l) => l.id === lang)!;
    const baseName = activeFile.name.replace(/\.[^.]+$/, '');
    updateActiveFile({
      language: lang,
      name: `${baseName}.${meta.extension}`,
      code: meta.template,
      flags: meta.defaultFlags,
    });
    setResult(null);
  };

  const handleRun = () => {
    const exec = executeCode(activeFile.language, activeFile.code, stdin);
    setResult(exec);
    if (exec.diagnostics.length > 0) {
      setOutputTab('problems');
    } else if (exec.htmlPreview) {
      setOutputTab('preview');
    } else if (exec.sqlTable) {
      setOutputTab('table');
    } else {
      setOutputTab('console');
    }
  };

  const handleNewFile = () => {
    const idx = files.length + 1;
    const nf: ScratchFile = {
      id: `file-${Date.now()}`,
      name: `script_${idx}.${langMeta.extension}`,
      language: activeFile.language,
      code: langMeta.template,
      flags: langMeta.defaultFlags,
    };
    setFiles((prev) => [...prev, nf]);
    setActiveFileId(nf.id);
    setResult(null);
  };

  const handleDeleteFile = (id: string) => {
    if (files.length <= 1) return;
    const next = files.filter((f) => f.id !== id);
    setFiles(next);
    if (activeFileId === id) {
      setActiveFileId(next[0].id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextCode = activeFile.code.slice(0, start) + '  ' + activeFile.code.slice(end);
      updateActiveFile({ code: nextCode });
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const lineCount = activeFile.code.split('\n').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            12 Languages · Local Offline Execution · Diagnostics & SQL / HTML Preview
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Polyglot Code Compilers
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateActiveFile({ code: langMeta.template })}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Template
          </button>
          <button
            type="button"
            onClick={() =>
              triggerBlobDownload(activeFile.code, activeFile.name, 'text/plain;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export File
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Run Code
          </button>
        </div>
      </div>

      {/* Language Picker Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {COMPILER_LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            type="button"
            onClick={() => handleSelectLanguage(lang.id)}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeFile.language === lang.id
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      {/* Main Split IDE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: File Tabs + Code Editor */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          {/* File Tabs Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <div className="flex items-center gap-1 overflow-x-auto">
              {files.map((file) => (
                <div
                  key={file.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono shrink-0 ${
                    file.id === activeFile.id
                      ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-medium'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFileId(file.id);
                      setResult(null);
                    }}
                  >
                    {file.name}
                  </button>
                  {files.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Close ${file.name}`}
                      onClick={() => handleDeleteFile(file.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                aria-label="New file tab"
                onClick={handleNewFile}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(activeFile.code);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {
                  setCopied(false);
                }
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Compiler Flags Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-slate-500 dark:text-slate-400">{langMeta.runtime}</span>
            <div className="flex items-center gap-2">
              <label htmlFor="compiler-flags" className="text-slate-500 dark:text-slate-400">
                Flags:
              </label>
              <input
                id="compiler-flags"
                type="text"
                value={activeFile.flags}
                onChange={(e) => updateActiveFile({ flags: e.target.value })}
                className="w-44 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Editor Area with Line Numbers */}
          <div className="flex flex-1 min-h-[360px] bg-slate-950 text-slate-100 font-mono text-xs leading-6">
            <div
              aria-hidden="true"
              className="select-none py-3.5 px-3 text-right text-slate-500 bg-slate-900/70 border-r border-slate-800 tabular-nums"
            >
              {Array.from({ length: Math.max(lineCount, 14) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              aria-label="Source code editor"
              spellCheck={false}
              value={activeFile.code}
              onChange={(e) => updateActiveFile({ code: e.target.value })}
              onKeyDown={handleKeyDown}
              className="flex-1 w-full p-3.5 bg-transparent text-slate-100 resize-none focus:outline-none leading-6"
            />
          </div>

          {/* Stdin Input Strip */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-col sm:flex-row sm:items-center gap-2">
            <label htmlFor="compiler-stdin" className="text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
              Standard Input (stdin):
            </label>
            <input
              id="compiler-stdin"
              type="text"
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Optional input lines passed to program..."
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>
        </div>

        {/* Right: Output Console / Live Preview / SQL Grid / Diagnostics */}
        <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'console', label: 'Console', icon: Terminal },
                  { id: 'preview', label: 'HTML Preview', icon: Globe },
                  { id: 'table', label: 'SQL Grid', icon: Table2 },
                  { id: 'problems', label: `Problems (${result?.diagnostics.length ?? 0})`, icon: AlertTriangle },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOutputTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                      outputTab === tab.id
                        ? 'bg-white dark:bg-[#121826] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>
            {result && (
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Exit {result.exitCode} · {result.durationMs}ms
              </span>
            )}
          </div>

          <div className="flex-1 p-4 min-h-[360px] overflow-auto">
            {!result ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 py-12">
                <Terminal className="w-7 h-7 mb-2 opacity-60" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Ready to compile and run {langMeta.label}
                </p>
                <p className="text-xs mt-1">
                  Click "Run Code" or press Ctrl+Enter to execute locally.
                </p>
              </div>
            ) : outputTab === 'preview' && result.htmlPreview ? (
              <iframe
                title="Live HTML Compiler Preview"
                sandbox="allow-scripts"
                srcDoc={result.htmlPreview}
                className="w-full h-[360px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white"
              />
            ) : outputTab === 'table' && result.sqlTable ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-left">
                      {result.sqlTable.columns.map((col) => (
                        <th
                          key={col}
                          className="py-2 px-3 font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                    {result.sqlTable.rows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="py-2 px-3 text-slate-700 dark:text-slate-300">
                            {val === null ? 'NULL' : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : outputTab === 'problems' ? (
              result.diagnostics.length === 0 ? (
                <p className="text-sm text-emerald-600 dark:text-emerald-400">
                  No syntax errors detected.
                </p>
              ) : (
                <ul className="space-y-2">
                  {result.diagnostics.map((d, i) => (
                    <li
                      key={i}
                      className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 font-mono"
                    >
                      Line {d.line}: {d.message}
                    </li>
                  ))}
                </ul>
              )
            ) : (
              <div className="space-y-3 font-mono text-xs">
                {result.stdout.length > 0 && (
                  <pre className="p-3.5 rounded-lg bg-slate-950 text-emerald-300 whitespace-pre-wrap overflow-x-auto">
                    {result.stdout.join('\n')}
                  </pre>
                )}
                {result.stderr.length > 0 && (
                  <pre className="p-3.5 rounded-lg bg-red-950/90 text-red-200 whitespace-pre-wrap overflow-x-auto">
                    {result.stderr.join('\n')}
                  </pre>
                )}
                {result.stdout.length === 0 && result.stderr.length === 0 && (
                  <p className="text-slate-500">Program exited with code {result.exitCode} (no output).</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
