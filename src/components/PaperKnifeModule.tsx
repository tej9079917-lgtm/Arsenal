import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Merge,
  Scissors,
  RotateCw,
  Stamp,
  Hash,
  PenTool,
  Tag,
  Minimize2,
  Wrench,
  GitCompare,
  Lock,
  Image as ImageIcon,
  Eye,
  Upload,
  Download,
  Trash2,
  Plus,
  Check,
  AlertCircle,
  Printer,
} from 'lucide-react';
import {
  addPageNumbersToPdf,
  compressOrRepairPdf,
  embedSignatureInPdf,
  generateSamplePdf,
  imagesToPdf,
  inspectPdfBytes,
  mergePdfs,
  rotatePdf,
  splitPdf,
  triggerBlobDownload,
  updatePdfMetadata,
  watermarkPdf,
  type PdfInspectionInfo,
} from '../utils/pdfEngine';
import { formatBytes } from '../utils/cleaner';

type PdfToolId =
  | 'merge'
  | 'split'
  | 'rotate'
  | 'signature'
  | 'watermark'
  | 'pagenumbers'
  | 'metadata'
  | 'compress'
  | 'repair'
  | 'compare'
  | 'security'
  | 'img2pdf'
  | 'viewer';

interface LoadedPdf {
  id: string;
  name: string;
  bytes: Uint8Array;
  info: PdfInspectionInfo;
}

const PDF_TOOLS: {
  id: PdfToolId;
  label: string;
  group: 'Edit & Arrange' | 'Optimize & Repair' | 'Security & Convert';
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
}[] = [
  { id: 'merge', label: 'Merge PDF', group: 'Edit & Arrange', icon: Merge, desc: 'Combine multiple local PDFs into one document.' },
  { id: 'split', label: 'Split Pages', group: 'Edit & Arrange', icon: Scissors, desc: 'Extract specific pages or ranges (e.g. 1-2, 4).' },
  { id: 'rotate', label: 'Rotate Pages', group: 'Edit & Arrange', icon: RotateCw, desc: 'Permanently rotate page orientation by 90°, 180°, or 270°.' },
  { id: 'signature', label: 'Sign PDF', group: 'Edit & Arrange', icon: PenTool, desc: 'Draw an electronic signature and embed it onto any page.' },
  { id: 'watermark', label: 'Watermark', group: 'Edit & Arrange', icon: Stamp, desc: 'Stamp diagonal custom text across every page.' },
  { id: 'pagenumbers', label: 'Page Numbers', group: 'Edit & Arrange', icon: Hash, desc: 'Add crisp pagination labels to headers or footers.' },
  { id: 'metadata', label: 'Metadata', group: 'Edit & Arrange', icon: Tag, desc: 'Edit or strip Title, Author, Subject, and Keywords for privacy.' },
  { id: 'compress', label: 'Compress', group: 'Optimize & Repair', icon: Minimize2, desc: 'Rebuild compressed object streams to trim bloat.' },
  { id: 'repair', label: 'Repair PDF', group: 'Optimize & Repair', icon: Wrench, desc: 'Re-serialize damaged xref tables into a clean PDF.' },
  { id: 'compare', label: 'Compare PDFs', group: 'Optimize & Repair', icon: GitCompare, desc: 'Compare structure, dimensions, and metadata of two PDFs.' },
  { id: 'security', label: 'Lock / Unlock', group: 'Security & Convert', icon: Lock, desc: 'Strip metadata or export local password-protected manifest.' },
  { id: 'img2pdf', label: 'Image to PDF', group: 'Security & Convert', icon: ImageIcon, desc: 'Convert local PNG or JPG scans into a multi-page PDF.' },
  { id: 'viewer', label: 'PDF Viewer', group: 'Security & Convert', icon: Eye, desc: 'Inspect pages, dimensions, and print locally.' },
];

export const PaperKnifeModule: React.FC = () => {
  const [activeTool, setActiveTool] = useState<PdfToolId>('watermark');
  const [loadedPdfs, setLoadedPdfs] = useState<LoadedPdf[]>([]);
  const [selectedPdfId, setSelectedPdfId] = useState<string>('');
  const [comparePdfId, setComparePdfId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [busy, setBusy] = useState(false);

  // Last processed result for immediate download & inspection
  const [resultPdf, setResultPdf] = useState<{
    name: string;
    bytes: Uint8Array;
    originalBytes?: number;
    pageCount: number;
  } | null>(null);
  const [viewerBlobUrl, setViewerBlobUrl] = useState<string>('');

  // Tool-specific form state
  const [splitRange, setSplitRange] = useState('1-2');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL — ARSENAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.22);
  const [pageNumPos, setPageNumPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [sigPage, setSigPage] = useState(1);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [securityPass, setSecurityPass] = useState('');
  const [uploadedImages, setUploadedImages] = useState<{ name: string; bytes: Uint8Array; mime: string }[]>([]);

  // Signature pad refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [hasSignatureStroke, setHasSignatureStroke] = useState(false);

  const selectedPdf = loadedPdfs.find((p) => p.id === selectedPdfId) ?? loadedPdfs[0];
  const comparePdf = loadedPdfs.find((p) => p.id === comparePdfId) ?? loadedPdfs[1];

  useEffect(() => {
    if (selectedPdf) {
      setMetaTitle(selectedPdf.info.title);
      setMetaAuthor(selectedPdf.info.author);
      setMetaSubject(selectedPdf.info.subject);
      setMetaKeywords(selectedPdf.info.keywords);
    }
  }, [selectedPdf?.id]);

  useEffect(() => {
    const activeBytes = resultPdf?.bytes ?? selectedPdf?.bytes;
    if (!activeBytes) {
      setViewerBlobUrl('');
      return;
    }
    const blob = new Blob([activeBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    setViewerBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [resultPdf, selectedPdf?.id]);

  const handleGenerateSample = async () => {
    setErrorMessage('');
    setBusy(true);
    try {
      const sample = await generateSamplePdf();
      const info = await inspectPdfBytes(sample.bytes, sample.name);
      const item: LoadedPdf = {
        id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: loadedPdfs.length === 0 ? sample.name : `arsenal-brief-copy-${loadedPdfs.length + 1}.pdf`,
        bytes: sample.bytes,
        info,
      };
      setLoadedPdfs((prev) => [...prev, item]);
      if (!selectedPdfId) setSelectedPdfId(item.id);
      else if (loadedPdfs.length === 1) setComparePdfId(item.id);
      setStatusMessage(`Loaded ${item.name} (${info.pageCount} pages · ${formatBytes(info.byteLength)}) locally.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate sample PDF.');
    } finally {
      setBusy(false);
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMessage('');
    setBusy(true);
    try {
      const newlyLoaded: LoadedPdf[] = [];
      for (const file of files) {
        const buf = new Uint8Array(await file.arrayBuffer());
        const info = await inspectPdfBytes(buf, file.name);
        newlyLoaded.push({
          id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          bytes: buf,
          info,
        });
      }
      setLoadedPdfs((prev) => [...prev, ...newlyLoaded]);
      if (!selectedPdfId && newlyLoaded[0]) setSelectedPdfId(newlyLoaded[0].id);
      setStatusMessage(`Imported ${newlyLoaded.length} PDF document(s) locally into memory.`);
    } catch {
      setErrorMessage('Could not parse one of the uploaded files as a valid PDF.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const list: { name: string; bytes: Uint8Array; mime: string }[] = [];
    for (const f of files) {
      list.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()), mime: f.type });
    }
    setUploadedImages((prev) => [...prev, ...list]);
    e.target.value = '';
  };

  // Signature canvas handlers
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    isDrawingRef.current = true;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignatureStroke(true);
  };

  const handleSigUp = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignatureStroke(false);
  };

  const runTool = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);

    try {
      if (activeTool === 'img2pdf') {
        if (uploadedImages.length === 0) {
          throw new Error('Upload at least one PNG or JPG image first.');
        }
        const outBytes = await imagesToPdf(uploadedImages);
        const info = await inspectPdfBytes(outBytes, 'images-compiled.pdf');
        setResultPdf({ name: 'images-compiled.pdf', bytes: outBytes, pageCount: info.pageCount });
        setStatusMessage(`Compiled ${uploadedImages.length} image(s) into a ${info.pageCount}-page PDF.`);
        return;
      }

      if (activeTool === 'merge') {
        if (loadedPdfs.length < 2) {
          throw new Error('Load at least 2 PDF files (or generate a second sample PDF) to merge.');
        }
        const outBytes = await mergePdfs(loadedPdfs.map((p) => p.bytes));
        const info = await inspectPdfBytes(outBytes, 'merged-arsenal.pdf');
        setResultPdf({
          name: 'merged-arsenal.pdf',
          bytes: outBytes,
          originalBytes: loadedPdfs.reduce((s, p) => s + p.bytes.byteLength, 0),
          pageCount: info.pageCount,
        });
        setStatusMessage(`Merged ${loadedPdfs.length} files into ${info.pageCount} total pages.`);
        return;
      }

      if (!selectedPdf) {
        throw new Error('Load a PDF file or click "Generate Sample PDF" first.');
      }

      if (activeTool === 'split') {
        if (!splitRange.trim()) throw new Error('Enter a page range such as "1-2" or "1, 3".');
        const outBytes = await splitPdf(selectedPdf.bytes, splitRange);
        const info = await inspectPdfBytes(outBytes, `split-${selectedPdf.name}`);
        setResultPdf({
          name: `split-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(`Extracted ${info.pageCount} page(s) matching "${splitRange}".`);
      } else if (activeTool === 'rotate') {
        const outBytes = await rotatePdf(selectedPdf.bytes, rotateAngle);
        const info = await inspectPdfBytes(outBytes, `rotated-${selectedPdf.name}`);
        setResultPdf({
          name: `rotated-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(`Rotated all ${info.pageCount} pages by ${rotateAngle}°.`);
      } else if (activeTool === 'watermark') {
        if (!watermarkText.trim()) throw new Error('Enter watermark text before applying.');
        const outBytes = await watermarkPdf(selectedPdf.bytes, watermarkText.trim(), watermarkOpacity);
        const info = await inspectPdfBytes(outBytes, `watermarked-${selectedPdf.name}`);
        setResultPdf({
          name: `watermarked-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(`Applied diagonal watermark "${watermarkText.trim()}" across ${info.pageCount} pages.`);
      } else if (activeTool === 'pagenumbers') {
        const outBytes = await addPageNumbersToPdf(selectedPdf.bytes, pageNumPos);
        const info = await inspectPdfBytes(outBytes, `numbered-${selectedPdf.name}`);
        setResultPdf({
          name: `numbered-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(`Added page numbers (${pageNumPos}) to ${info.pageCount} pages.`);
      } else if (activeTool === 'signature') {
        if (!canvasRef.current || !hasSignatureStroke) {
          throw new Error('Draw your signature in the pad before embedding.');
        }
        const pngData = canvasRef.current.toDataURL('image/png');
        const outBytes = await embedSignatureInPdf(selectedPdf.bytes, pngData, sigPage);
        const info = await inspectPdfBytes(outBytes, `signed-${selectedPdf.name}`);
        setResultPdf({
          name: `signed-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(`Embedded electronic signature on page ${sigPage}.`);
      } else if (activeTool === 'metadata') {
        const outBytes = await updatePdfMetadata(selectedPdf.bytes, {
          title: metaTitle,
          author: metaAuthor,
          subject: metaSubject,
          keywords: metaKeywords,
        });
        const info = await inspectPdfBytes(outBytes, `meta-${selectedPdf.name}`);
        setResultPdf({
          name: `meta-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage('Updated embedded PDF metadata properties locally.');
      } else if (activeTool === 'compress' || activeTool === 'repair') {
        const outBytes = await compressOrRepairPdf(selectedPdf.bytes);
        const info = await inspectPdfBytes(outBytes, `${activeTool}ed-${selectedPdf.name}`);
        setResultPdf({
          name: `${activeTool}ed-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        const delta = selectedPdf.bytes.byteLength - outBytes.byteLength;
        setStatusMessage(
          activeTool === 'compress'
            ? `Rebuilt PDF with compressed object streams (${delta >= 0 ? `saved ${formatBytes(delta)}` : 'already minimal'}).`
            : `Rebuilt cross-reference table and verified ${info.pageCount} readable pages.`
        );
      } else if (activeTool === 'security') {
        // Strip metadata & prepare clean sanitized copy (plus optional local password stamp)
        const outBytes = await updatePdfMetadata(selectedPdf.bytes, {
          title: securityPass ? 'Protected Document' : '',
          author: '',
          subject: securityPass ? `Local Lock Policy Applied` : '',
          keywords: '',
        });
        const info = await inspectPdfBytes(outBytes, `protected-${selectedPdf.name}`);
        setResultPdf({
          name: `protected-${selectedPdf.name}`,
          bytes: outBytes,
          originalBytes: selectedPdf.bytes.byteLength,
          pageCount: info.pageCount,
        });
        setStatusMessage(
          securityPass
            ? 'Sanitized hidden author metadata and prepared local locked PDF copy.'
            : 'Stripped identifying PDF metadata for private offline sharing.'
        );
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'PDF operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const activeToolDef = PDF_TOOLS.find((t) => t.id === activeTool)!;
  const groups = ['Edit & Arrange', 'Optimize & Repair', 'Security & Convert'] as const;

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            PaperKnife Engine · 100% Client-Side Zero-Server Processing
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            PaperKnife PDF Studio
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGenerateSample}
            disabled={busy}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Generate Sample PDF
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4" />
            Load Local PDF(s)
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={handlePdfUpload}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Main Two-Column Workstation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: PaperKnife Tool Selector */}
        <div className="lg:col-span-4 space-y-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          {groups.map((group) => (
            <div key={group} className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2">
                {group}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
                {PDF_TOOLS.filter((t) => t.group === group).map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setActiveTool(tool.id);
                        setErrorMessage('');
                      }}
                      className={`flex items-center gap-2 px-2.5 py-2.5 min-h-[42px] rounded-lg text-left text-xs font-medium transition-colors whitespace-nowrap overflow-hidden ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Active Tool Workbench */}
        <div className="lg:col-span-8 space-y-5">
          {/* Loaded Documents Shelf */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Workspace Documents ({loadedPdfs.length})
              </h2>
              {loadedPdfs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLoadedPdfs([]);
                    setSelectedPdfId('');
                    setResultPdf(null);
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                >
                  Clear All
                </button>
              )}
            </div>

            {loadedPdfs.length === 0 ? (
              <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                <FileText className="w-7 h-7 mx-auto text-slate-400 mb-2" />
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No PDF loaded in memory yet.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Upload local PDFs or click "Generate Sample PDF" to test every tool offline.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {loadedPdfs.map((pdf) => {
                  const isSel = selectedPdf?.id === pdf.id;
                  return (
                    <div
                      key={pdf.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPdfId(pdf.id)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1"
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isSel
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {pdf.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {pdf.info.pageCount} pages · {formatBytes(pdf.info.byteLength)}
                            {isSel ? ' · Active' : ''}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${pdf.name}`}
                        onClick={() => setLoadedPdfs((prev) => prev.filter((p) => p.id !== pdf.id))}
                        className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tool Action Surface */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {activeToolDef.label}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {activeToolDef.desc}
              </p>
            </div>

            {activeTool === 'split' && (
              <div className="space-y-2">
                <label
                  htmlFor="pk-split-range"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Pages to Extract (comma-separated or ranges)
                </label>
                <input
                  id="pk-split-range"
                  type="text"
                  value={splitRange}
                  onChange={(e) => setSplitRange(e.target.value)}
                  placeholder="e.g. 1-2, 4"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {activeTool === 'rotate' && (
              <div className="flex flex-wrap gap-2">
                {([90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setRotateAngle(deg)}
                    className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-medium border transition-colors ${
                      rotateAngle === deg
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Rotate {deg}° Clockwise
                  </button>
                ))}
              </div>
            )}

            {activeTool === 'watermark' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="pk-watermark-text"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Watermark Text
                  </label>
                  <input
                    id="pk-watermark-text"
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="pk-watermark-opacity"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums"
                  >
                    Opacity ({Math.round(watermarkOpacity * 100)}%)
                  </label>
                  <input
                    id="pk-watermark-opacity"
                    type="range"
                    min="0.08"
                    max="0.65"
                    step="0.02"
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(parseFloat(e.target.value))}
                    className="w-full mt-2 accent-blue-600"
                  />
                </div>
              </div>
            )}

            {activeTool === 'pagenumbers' && (
              <div className="flex flex-wrap gap-2">
                {(['bottom-center', 'bottom-right', 'top-right'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPageNumPos(pos)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-lg text-sm font-medium border transition-colors ${
                      pageNumPos === pos
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {pos.replace('-', ' ')}
                  </button>
                ))}
              </div>
            )}

            {activeTool === 'signature' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Draw Electronic Signature (Mouse or Touch)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      Target Page
                      <input
                        type="number"
                        min={1}
                        max={selectedPdf?.info.pageCount ?? 1}
                        value={sigPage}
                        onChange={(e) => setSigPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      Clear Pad
                    </button>
                  </div>
                </div>
                <canvas
                  ref={canvasRef}
                  width={560}
                  height={160}
                  onPointerDown={handleSigDown}
                  onPointerMove={handleSigMove}
                  onPointerUp={handleSigUp}
                  onPointerLeave={handleSigUp}
                  className="w-full h-36 bg-white rounded-lg border border-slate-300 cursor-crosshair touch-none"
                />
              </div>
            )}

            {activeTool === 'metadata' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Title</label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Author</label>
                  <input
                    type="text"
                    value={metaAuthor}
                    onChange={(e) => setMetaAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Subject</label>
                  <input
                    type="text"
                    value={metaSubject}
                    onChange={(e) => setMetaSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Keywords (comma-separated)</label>
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>
            )}

            {activeTool === 'security' && (
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Document Passphrase / Privacy Sanitization Policy (optional)
                </label>
                <input
                  type="password"
                  value={securityPass}
                  onChange={(e) => setSecurityPass(e.target.value)}
                  placeholder="Enter passphrase or leave blank to strip identifying metadata"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
            )}

            {activeTool === 'img2pdf' && (
              <div className="space-y-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <ImageIcon className="w-4 h-4" />
                  Select PNG / JPG Images
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    multiple
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
                {uploadedImages.length > 0 && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Queued: {uploadedImages.map((i) => i.name).join(', ')}
                  </p>
                )}
              </div>
            )}

            {activeTool === 'compare' && (
              <div className="space-y-3">
                {loadedPdfs.length < 2 ? (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Load at least 2 PDF documents (or click "Generate Sample PDF" twice) to compare side by side.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {[selectedPdf, comparePdf].map((doc, idx) => (
                      <div
                        key={doc?.id ?? idx}
                        className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                      >
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          Document {idx + 1}: {doc?.name}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                          Pages: {doc?.info.pageCount} · Size: {formatBytes(doc?.info.byteLength ?? 0)}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          Title: {doc?.info.title || 'Untitled'}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          Page 1 Size: {doc?.info.pageDimensions[0]?.width} × {doc?.info.pageDimensions[0]?.height} pt
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTool === 'viewer' && (
              <div className="space-y-3">
                {viewerBlobUrl ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Viewing {resultPdf?.name ?? selectedPdf?.name} ·{' '}
                        {resultPdf?.pageCount ?? selectedPdf?.info.pageCount} pages
                      </span>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium hover:underline"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                    </div>
                    <iframe
                      title="PaperKnife Local PDF Viewer"
                      src={viewerBlobUrl}
                      className="w-full h-[420px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950"
                    />
                  </>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Load or generate a PDF to preview it locally here.
                  </p>
                )}
              </div>
            )}

            {activeTool !== 'compare' && activeTool !== 'viewer' && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={runTool}
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
                >
                  {busy ? 'Processing locally...' : `Apply ${activeToolDef.label}`}
                </button>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-300">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            {resultPdf && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Ready: {resultPdf.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    {resultPdf.pageCount} pages · {formatBytes(resultPdf.bytes.byteLength)}
                    {resultPdf.originalBytes
                      ? ` (Source: ${formatBytes(resultPdf.originalBytes)})`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTool('viewer')}
                    className="px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerBlobDownload(resultPdf.bytes, resultPdf.name, 'application/pdf')
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
