import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Table,
  Minus,
  Undo2,
  Redo2,
  Download,
  Printer,
  Plus,
  Trash2,
  Search,
  Quote,
} from 'lucide-react';
import { triggerBlobDownload } from '../../utils/pdfEngine';

interface WordDoc {
  id: string;
  title: string;
  html: string;
  updatedAt: string;
}

const DEFAULT_DOCS: WordDoc[] = [
  {
    id: 'doc-1',
    title: 'Project Proposal — Arsenal Suite',
    updatedAt: 'Today',
    html: `<h1>Arsenal Cross-Platform Engineering Brief</h1><p>This document is authored inside <strong>Arsenal Mini Word</strong> with full local auto-save across Windows and Android browsers.</p><h2>Key Objectives</h2><ul><li>Zero-server document creation with instant .doc, .html, and plain text export.</li><li>Integrated rich-text formatting including headings, tables, lists, alignment, and Find &amp; Replace.</li><li>Seamless offline access through Progressive Web App caching.</li></ul><h2>Milestone Schedule</h2><table><thead><tr><th>Phase</th><th>Deliverable</th><th>Target</th></tr></thead><tbody><tr><td>Phase 1</td><td>ForgePDF &amp; MediaVault Engine</td><td>Complete</td></tr><tr><td>Phase 2</td><td>Polyglot Compilers &amp; Offline AI</td><td>Complete</td></tr><tr><td>Phase 3</td><td>Mini Word, Excel &amp; PowerPoint</td><td>Active</td></tr></tbody></table>`,
  },
];

export const MiniWord: React.FC = () => {
  const [docs, setDocs] = useState<WordDoc[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_office_word_docs');
      return saved ? JSON.parse(saved) : DEFAULT_DOCS;
    } catch {
      return DEFAULT_DOCS;
    }
  });
  const [activeDocId, setActiveDocId] = useState<string>(() => docs[0]?.id ?? 'doc-1');
  const [zoom, setZoom] = useState<number>(100);
  const [showFind, setShowFind] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const activeDoc = docs.find((d) => d.id === activeDocId) ?? docs[0];

  useEffect(() => {
    localStorage.setItem('arsenal_office_word_docs', JSON.stringify(docs));
  }, [docs]);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== activeDoc.html) {
      editorRef.current.innerHTML = activeDoc.html;
    }
    const plain = (editorRef.current?.innerText ?? '').trim();
    setCharCount(plain.length);
    setWordCount(plain ? plain.split(/\s+/).length : 0);
  }, [activeDoc.id]);

  const syncFromEditor = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const plain = editorRef.current.innerText.trim();
    setCharCount(plain.length);
    setWordCount(plain ? plain.split(/\s+/).length : 0);
    setDocs((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id
          ? {
              ...d,
              html,
              updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
          : d
      )
    );
  };

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    syncFromEditor();
  };

  const insertTable = () => {
    const html =
      '<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>Item A</td><td>Value</td><td>Notes</td></tr><tr><td>Item B</td><td>Value</td><td>Notes</td></tr></tbody></table><p></p>';
    exec('insertHTML', html);
  };

  const handleReplaceAll = () => {
    if (!findQuery || !editorRef.current) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const updated = editorRef.current.innerHTML.replace(new RegExp(escaped, 'gi'), replaceQuery);
    editorRef.current.innerHTML = updated;
    syncFromEditor();
  };

  const handleCreateDoc = () => {
    const nd: WordDoc = {
      id: `doc-${Date.now()}`,
      title: `Untitled Document ${docs.length + 1}`,
      html: '<h1>Untitled Document</h1><p>Start typing here...</p>',
      updatedAt: 'Just now',
    };
    setDocs((prev) => [nd, ...prev]);
    setActiveDocId(nd.id);
  };

  const exportAsDoc = () => {
    const fullDoc = `<!doctype html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${activeDoc.title}</title><style>body{font-family:Calibri,Arial,sans-serif;line-height:1.6;padding:24px;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #cbd5e1;padding:6px 10px;}</style></head><body>${activeDoc.html}</body></html>`;
    triggerBlobDownload(fullDoc, `${activeDoc.title.replace(/\s+/g, '_')}.doc`, 'application/msword');
  };

  const exportAsHtml = () => {
    const fullHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${activeDoc.title}</title></head><body>${activeDoc.html}</body></html>`;
    triggerBlobDownload(fullHtml, `${activeDoc.title.replace(/\s+/g, '_')}.html`, 'text/html');
  };

  const exportAsTxt = () => {
    const text = editorRef.current?.innerText ?? '';
    triggerBlobDownload(text, `${activeDoc.title.replace(/\s+/g, '_')}.txt`, 'text/plain');
  };

  return (
    <div className="space-y-4">
      {/* Document Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <select
            aria-label="Switch Word document"
            value={activeDoc.id}
            onChange={(e) => setActiveDocId(e.target.value)}
            className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs max-w-[180px]"
          >
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
          <input
            aria-label="Document title"
            type="text"
            value={activeDoc.title}
            onChange={(e) =>
              setDocs((prev) =>
                prev.map((d) => (d.id === activeDoc.id ? { ...d, title: e.target.value } : d))
              )
            }
            className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-500 bg-transparent text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCreateDoc}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
          <button
            type="button"
            onClick={exportAsDoc}
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            .DOC
          </button>
          <button
            type="button"
            onClick={exportAsHtml}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            .HTML
          </button>
          <button
            type="button"
            onClick={exportAsTxt}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            .TXT
          </button>
          <button
            type="button"
            aria-label="Print document"
            onClick={() => window.print()}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          {docs.length > 1 && (
            <button
              type="button"
              aria-label="Delete document"
              onClick={() => {
                const rest = docs.filter((d) => d.id !== activeDoc.id);
                setDocs(rest);
                setActiveDocId(rest[0].id);
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Formatting Ribbon */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex flex-wrap items-center gap-1.5">
        <select
          aria-label="Paragraph style"
          defaultValue="P"
          onChange={(e) => exec('formatBlock', e.target.value)}
          className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
        >
          <option value="P">Normal Text</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
        </select>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {[
          { label: 'Bold', cmd: 'bold', icon: Bold },
          { label: 'Italic', cmd: 'italic', icon: Italic },
          { label: 'Underline', cmd: 'underline', icon: Underline },
          { label: 'Strikethrough', cmd: 'strikeThrough', icon: Strikethrough },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.cmd}
              type="button"
              aria-label={btn.label}
              onClick={() => exec(btn.cmd)}
              className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <input
          type="color"
          aria-label="Text color"
          defaultValue="#0f172a"
          onChange={(e) => exec('foreColor', e.target.value)}
          className="w-7 h-7 p-0.5 rounded border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
        />

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {[
          { label: 'Align left', cmd: 'justifyLeft', icon: AlignLeft },
          { label: 'Align center', cmd: 'justifyCenter', icon: AlignCenter },
          { label: 'Align right', cmd: 'justifyRight', icon: AlignRight },
          { label: 'Bulleted list', cmd: 'insertUnorderedList', icon: List },
          { label: 'Numbered list', cmd: 'insertOrderedList', icon: ListOrdered },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.cmd}
              type="button"
              aria-label={btn.label}
              onClick={() => exec(btn.cmd)}
              className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

        <button
          type="button"
          aria-label="Insert blockquote"
          onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Quote className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Insert table"
          onClick={insertTable}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Table className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Insert divider"
          onClick={() => exec('insertHorizontalRule')}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Undo"
          onClick={() => exec('undo')}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Redo"
          onClick={() => exec('redo')}
          className="p-2 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowFind((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Search className="w-3.5 h-3.5" />
          Find & Replace
        </button>
      </div>

      {showFind && (
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find text..."
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with..."
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          />
          <button
            type="button"
            onClick={handleReplaceAll}
            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold"
          >
            Replace All
          </button>
        </div>
      )}

      {/* Paper Canvas */}
      <div className="bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-8 overflow-x-auto">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromEditor}
          style={{ fontSize: `${zoom}%` }}
          className="arsenal-word-editor max-w-3xl mx-auto min-h-[420px] bg-white dark:bg-[#121826] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-lg p-6 sm:p-10 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </div>

      {/* Document Footer Stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums px-1">
        <span>
          {wordCount} words · {charCount} characters · ~{Math.max(1, Math.ceil(wordCount / 200))} min read · Saved {activeDoc.updatedAt}
        </span>
        <div className="flex items-center gap-2">
          <span>Zoom:</span>
          {[85, 100, 115].map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              className={`px-2 py-0.5 rounded ${
                zoom === z
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {z}%
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
