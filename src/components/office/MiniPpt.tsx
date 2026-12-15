import React, { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Play,
  ChevronLeft,
  ChevronRight,
  Download,
  X,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { triggerBlobDownload } from '../../utils/pdfEngine';

type SlideLayout = 'title' | 'bullets' | 'two-column' | 'metric';
type DeckTheme = 'slate' | 'daylight' | 'cobalt' | 'forest';

interface SlideItem {
  id: string;
  layout: SlideLayout;
  title: string;
  subtitle: string;
  bullets: string;
  rightColumn: string;
  metricValue: string;
  metricLabel: string;
  notes: string;
}

const DEFAULT_SLIDES: SlideItem[] = [
  {
    id: 'slide-1',
    layout: 'title',
    title: 'Arsenal Utility Workstation',
    subtitle: 'Unified Windows & Android Local-First Productivity Suite',
    bullets: '',
    rightColumn: '',
    metricValue: '',
    metricLabel: '',
    notes: 'Introduce the cross-platform architecture and offline-first privacy guarantees.',
  },
  {
    id: 'slide-2',
    layout: 'bullets',
    title: 'Core Open-Source Engines',
    subtitle: 'Built directly into one cohesive workspace',
    bullets:
      'PaperKnife PDF Studio — Zero-server merge, split, sign, watermark & repair\nSeal Media Studio — yt-dlp, aria2c, mutagen metadata & script templates\nOpenAPK Directory — Verified FOSS Android & Windows releases\nPolyglot Compilers & Offline AI — 12 languages + local GGUF hub',
    rightColumn: '',
    metricValue: '',
    metricLabel: '',
    notes: 'Highlight how every module works without requiring third-party cloud uploads.',
  },
  {
    id: 'slide-3',
    layout: 'metric',
    title: 'Storage Reclaimed Locally',
    subtitle: 'Safe detection of hidden folders & uninstalled app residues',
    bullets: 'Quarantine & instant restore\nProtected security folders locked\nExportable PowerShell & ADB cleanup scripts',
    rightColumn: '',
    metricValue: '3.8 GB',
    metricLabel: 'Average residual cache & orphaned OBB recovered per device',
    notes: 'Walk through the safety tiers before running a live cleanup.',
  },
];

const THEME_STYLES: Record<
  DeckTheme,
  { name: string; canvas: string; title: string; body: string; accent: string }
> = {
  slate: {
    name: 'Slate Executive',
    canvas: 'bg-slate-950 text-slate-100 border-slate-800',
    title: 'text-white',
    body: 'text-slate-300',
    accent: 'text-blue-400',
  },
  daylight: {
    name: 'Daylight Clean',
    canvas: 'bg-white text-slate-900 border-slate-200',
    title: 'text-slate-950',
    body: 'text-slate-600',
    accent: 'text-blue-600',
  },
  cobalt: {
    name: 'Cobalt Studio',
    canvas: 'bg-[#0C1938] text-slate-50 border-blue-900/60',
    title: 'text-white',
    body: 'text-blue-100/85',
    accent: 'text-sky-300',
  },
  forest: {
    name: 'Forest Minimal',
    canvas: 'bg-[#0F1F1C] text-emerald-50 border-emerald-900/60',
    title: 'text-white',
    body: 'text-emerald-100/80',
    accent: 'text-emerald-400',
  },
};

export const MiniPpt: React.FC = () => {
  const [slides, setSlides] = useState<SlideItem[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_office_ppt_slides');
      return saved ? JSON.parse(saved) : DEFAULT_SLIDES;
    } catch {
      return DEFAULT_SLIDES;
    }
  });
  const [theme, setTheme] = useState<DeckTheme>('slate');
  const [activeIndex, setActiveIndex] = useState(0);
  const [presenting, setPresenting] = useState(false);

  const activeSlide = slides[activeIndex] ?? slides[0];
  const themeStyle = THEME_STYLES[theme];

  useEffect(() => {
    localStorage.setItem('arsenal_office_ppt_slides', JSON.stringify(slides));
  }, [slides]);

  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresenting(false);
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        setActiveIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, slides.length]);

  const updateSlide = (patch: Partial<SlideItem>) => {
    setSlides((prev) => prev.map((s, idx) => (idx === activeIndex ? { ...s, ...patch } : s)));
  };

  const addSlide = (layout: SlideLayout = 'bullets') => {
    const ns: SlideItem = {
      id: `slide-${Date.now()}`,
      layout,
      title: 'New Slide Heading',
      subtitle: 'Supporting subtitle or context',
      bullets: 'Key takeaway one\nKey takeaway two\nKey takeaway three',
      rightColumn: 'Secondary detail or comparison column',
      metricValue: '99.9%',
      metricLabel: 'Target reliability metric',
      notes: '',
    };
    setSlides((prev) => [...prev, ns]);
    setActiveIndex(slides.length);
  };

  const duplicateSlide = () => {
    const copy = { ...activeSlide, id: `slide-${Date.now()}` };
    const next = [...slides];
    next.splice(activeIndex + 1, 0, copy);
    setSlides(next);
    setActiveIndex(activeIndex + 1);
  };

  const moveSlide = (dir: -1 | 1) => {
    const target = activeIndex + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[activeIndex], next[target]] = [next[target], next[activeIndex]];
    setSlides(next);
    setActiveIndex(target);
  };

  const deleteSlide = () => {
    if (slides.length <= 1) return;
    const next = slides.filter((_, idx) => idx !== activeIndex);
    setSlides(next);
    setActiveIndex(Math.max(0, activeIndex - 1));
  };

  const exportDeckHtml = () => {
    const bg = theme === 'daylight' ? '#ffffff' : theme === 'cobalt' ? '#0C1938' : theme === 'forest' ? '#0F1F1C' : '#020617';
    const fg = theme === 'daylight' ? '#0f172a' : '#f8fafc';
    const sections = slides
      .map(
        (s, i) => `
      <section class="slide" style="display:${i === 0 ? 'flex' : 'none'}">
        <h1>${s.title}</h1>
        <p class="sub">${s.subtitle}</p>
        ${s.layout === 'metric' ? `<div class="metric">${s.metricValue}<span>${s.metricLabel}</span></div>` : ''}
        ${s.bullets ? `<ul>${s.bullets.split('\n').filter(Boolean).map((b) => `<li>${b}</li>`).join('')}</ul>` : ''}
      </section>`
      )
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Arsenal Presentation</title><style>body{margin:0;background:${bg};color:${fg};font-family:system-ui,sans-serif}.slide{height:100vh;padding:8vw;box-sizing:border-box;flex-direction:column;justify-content:center}h1{font-size:3rem;margin:0 0 1rem}.sub{font-size:1.35rem;opacity:.78;margin:0 0 2rem}ul{font-size:1.3rem;line-height:1.8}.metric{font-size:4.5rem;font-weight:800;margin:1rem 0}.metric span{display:block;font-size:1.2rem;font-weight:400;opacity:.75}.nav{position:fixed;bottom:20px;right:24px;opacity:.7;font-size:.9rem}</style></head><body>${sections}<div class="nav">Use Left / Right arrows to navigate</div><script>let i=0;const s=document.querySelectorAll('.slide');function show(n){s[i].style.display='none';i=(n+s.length)%s.length;s[i].style.display='flex';}window.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' ')show(i+1);if(e.key==='ArrowLeft')show(i-1);});</script></body></html>`;
    triggerBlobDownload(html, 'arsenal-presentation.html', 'text/html');
  };

  const renderSlideCanvas = (slide: SlideItem, isFullscreen = false) => {
    const bulletItems = slide.bullets
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return (
      <div
        className={`w-full aspect-video rounded-xl border p-6 sm:p-10 flex flex-col justify-center overflow-hidden ${themeStyle.canvas} ${
          isFullscreen ? 'max-w-5xl shadow-2xl' : ''
        }`}
      >
        {slide.layout === 'title' && (
          <div className="space-y-4 max-w-2xl">
            <div className="w-12 h-1 bg-blue-500 rounded-full" />
            <h2
              className={`font-display font-bold tracking-tight ${themeStyle.title} ${
                isFullscreen ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              {slide.title}
            </h2>
            <p className={`${themeStyle.body} ${isFullscreen ? 'text-xl' : 'text-sm sm:text-base'}`}>
              {slide.subtitle}
            </p>
          </div>
        )}

        {slide.layout === 'bullets' && (
          <div className="space-y-4">
            <div>
              <h2
                className={`font-display font-bold tracking-tight ${themeStyle.title} ${
                  isFullscreen ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
                }`}
              >
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p className={`mt-1 ${themeStyle.body} ${isFullscreen ? 'text-lg' : 'text-xs sm:text-sm'}`}>
                  {slide.subtitle}
                </p>
              )}
            </div>
            <ul
              className={`space-y-2 list-disc pl-5 ${themeStyle.body} ${
                isFullscreen ? 'text-lg' : 'text-xs sm:text-sm'
              }`}
            >
              {bulletItems.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        )}

        {slide.layout === 'two-column' && (
          <div className="space-y-4">
            <h2
              className={`font-display font-bold tracking-tight ${themeStyle.title} ${
                isFullscreen ? 'text-3xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {slide.title}
            </h2>
            <div className="grid grid-cols-2 gap-6">
              <ul
                className={`space-y-2 list-disc pl-4 ${themeStyle.body} ${
                  isFullscreen ? 'text-base' : 'text-xs sm:text-sm'
                }`}
              >
                {bulletItems.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
              <p className={`${themeStyle.body} ${isFullscreen ? 'text-base' : 'text-xs sm:text-sm'} whitespace-pre-wrap`}>
                {slide.rightColumn}
              </p>
            </div>
          </div>
        )}

        {slide.layout === 'metric' && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 space-y-2">
              <p
                className={`font-display font-extrabold tabular-nums ${themeStyle.accent} ${
                  isFullscreen ? 'text-6xl' : 'text-4xl sm:text-5xl'
                }`}
              >
                {slide.metricValue || '0%'}
              </p>
              <p className={`${themeStyle.body} ${isFullscreen ? 'text-base' : 'text-xs sm:text-sm'}`}>
                {slide.metricLabel}
              </p>
            </div>
            <div className="sm:col-span-7 space-y-3">
              <h2
                className={`font-display font-bold ${themeStyle.title} ${
                  isFullscreen ? 'text-3xl' : 'text-xl sm:text-2xl'
                }`}
              >
                {slide.title}
              </h2>
              <ul
                className={`space-y-1.5 list-disc pl-4 ${themeStyle.body} ${
                  isFullscreen ? 'text-base' : 'text-xs sm:text-sm'
                }`}
              >
                {bulletItems.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addSlide('bullets')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Slide
          </button>
          <select
            aria-label="Slide layout"
            value={activeSlide.layout}
            onChange={(e) => updateSlide({ layout: e.target.value as SlideLayout })}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          >
            <option value="title">Title Slide</option>
            <option value="bullets">Title & Bullets</option>
            <option value="two-column">Two Column</option>
            <option value="metric">Big Metric Callout</option>
          </select>
          <select
            aria-label="Presentation theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value as DeckTheme)}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          >
            {(Object.keys(THEME_STYLES) as DeckTheme[]).map((k) => (
              <option key={k} value={k}>
                {THEME_STYLES[k].name}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Duplicate slide"
            onClick={duplicateSlide}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move slide up"
            onClick={() => moveSlide(-1)}
            disabled={activeIndex === 0}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Move slide down"
            onClick={() => moveSlide(1)}
            disabled={activeIndex === slides.length - 1}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          {slides.length > 1 && (
            <button
              type="button"
              aria-label="Delete slide"
              onClick={deleteSlide}
              className="p-2 rounded-lg text-slate-400 hover:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportDeckHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Export Deck
          </button>
          <button
            type="button"
            onClick={() => setPresenting(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Present
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Slide Filmstrip */}
        <div className="lg:col-span-3 space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                idx === activeIndex
                  ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Slide {idx + 1} · {s.layout}
              </p>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                {s.title || 'Untitled Slide'}
              </p>
            </button>
          ))}
        </div>

        {/* Center: Live Slide Preview + Editor Controls */}
        <div className="lg:col-span-9 space-y-4">
          {renderSlideCanvas(activeSlide)}

          {/* Content Inspector */}
          <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Slide Heading
                </label>
                <input
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) => updateSlide({ title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Subtitle / Kicker
                </label>
                <input
                  type="text"
                  value={activeSlide.subtitle}
                  onChange={(e) => updateSlide({ subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
              </div>
            </div>

            {activeSlide.layout === 'metric' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Metric Number
                  </label>
                  <input
                    type="text"
                    value={activeSlide.metricValue}
                    onChange={(e) => updateSlide({ metricValue: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Metric Caption
                  </label>
                  <input
                    type="text"
                    value={activeSlide.metricLabel}
                    onChange={(e) => updateSlide({ metricLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>
            )}

            {activeSlide.layout !== 'title' && (
              <div className={`grid grid-cols-1 ${activeSlide.layout === 'two-column' ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Bullet Points (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={activeSlide.bullets}
                    onChange={(e) => updateSlide({ bullets: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                  />
                </div>
                {activeSlide.layout === 'two-column' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Right Column Text
                    </label>
                    <textarea
                      rows={3}
                      value={activeSlide.rightColumn}
                      onChange={(e) => updateSlide({ rightColumn: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Speaker Notes
              </label>
              <input
                type="text"
                value={activeSlide.notes}
                onChange={(e) => updateSlide({ notes: e.target.value })}
                placeholder="Private notes for presenting..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Presenter Modal */}
      {presenting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Presentation Mode"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            aria-label="Exit presentation mode"
            onClick={() => setPresenting(false)}
            className="absolute top-4 right-4 p-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>

          {renderSlideCanvas(activeSlide, true)}

          <div className="mt-6 flex items-center gap-4 text-white">
            <button
              type="button"
              aria-label="Previous slide"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-mono tabular-nums">
              {activeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              aria-label="Next slide"
              disabled={activeIndex === slides.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(slides.length - 1, i + 1))}
              className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
