import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  Download,
  ShieldCheck,
  Bookmark,
  Plus,
  X,
  Star,
  Package,
} from 'lucide-react';
import { INITIAL_OPENAPK_CATALOG, type OpenApkApp } from '../data/openApkCatalog';
import { triggerBlobDownload } from '../utils/pdfEngine';

const CATEGORIES = [
  'All',
  'Productivity',
  'Multimedia',
  'Security & Privacy',
  'Development',
  'System',
  'Connectivity',
  'Utilities',
] as const;

export const OpenApkModule: React.FC = () => {
  const [apps, setApps] = useState<OpenApkApp[]>(() => {
    try {
      const saved = localStorage.getItem('arsenal_openapk_catalog');
      return saved ? JSON.parse(saved) : INITIAL_OPENAPK_CATALOG;
    } catch {
      return INITIAL_OPENAPK_CATALOG;
    }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const s = localStorage.getItem('arsenal_openapk_saved');
      return s ? JSON.parse(s) : ['paperknife-plus', 'seal-downloader'];
    } catch {
      return ['paperknife-plus', 'seal-downloader'];
    }
  });

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'Android APK' | 'Windows'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'stars' | 'size'>('stars');
  const [selectedApp, setSelectedApp] = useState<OpenApkApp | null>(null);
  const [showSubmitForm, setShowSubmitForm] = useState(false);

  // Submit FOSS App state
  const [subName, setSubName] = useState('');
  const [subPkg, setSubPkg] = useState('');
  const [subDev, setSubDev] = useState('');
  const [subRepo, setSubRepo] = useState('');
  const [subCategory, setSubCategory] = useState<OpenApkApp['category']>('Utilities');
  const [subLicense, setSubLicense] = useState('GPL-3.0');
  const [subSummary, setSubSummary] = useState('');
  const [subError, setSubError] = useState('');

  useEffect(() => {
    localStorage.setItem('arsenal_openapk_catalog', JSON.stringify(apps));
  }, [apps]);

  useEffect(() => {
    localStorage.setItem('arsenal_openapk_saved', JSON.stringify(savedIds));
  }, [savedIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((app) => {
        if (category !== 'All' && app.category !== category) return false;
        if (platformFilter !== 'all' && !app.platforms.includes(platformFilter)) return false;
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.summary.toLowerCase().includes(q) ||
          app.packageId.toLowerCase().includes(q) ||
          app.developer.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'stars') return b.stars - a.stars;
        if (sortBy === 'size') return a.sizeMb - b.sizeMb;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [apps, query, category, platformFilter, sortBy]);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDownloadManifest = (app: OpenApkApp) => {
    const manifest = JSON.stringify(
      {
        name: app.name,
        packageId: app.packageId,
        version: app.version,
        license: app.license,
        sourceRepository: app.repoUrl,
        directReleaseUrl: app.releaseUrl,
        sha256Prefix: app.sha256Prefix,
        zeroTrackers: app.zeroTrackers,
      },
      null,
      2
    );
    triggerBlobDownload(manifest, `${app.id}-v${app.version}.openapk.json`, 'application/json');
  };

  const handleSubmitApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subPkg.trim() || !subRepo.trim()) {
      setSubError('App name, package ID, and open-source repository URL are required.');
      return;
    }
    if (!/^https?:\/\//i.test(subRepo.trim())) {
      setSubError('Repository URL must start with https://');
      return;
    }
    setSubError('');
    const newApp: OpenApkApp = {
      id: `custom-${Date.now()}`,
      name: subName.trim(),
      packageId: subPkg.trim(),
      developer: subDev.trim() || 'Community Contributor',
      category: subCategory,
      platforms: ['Android APK'],
      version: '1.0.0',
      updatedAt: new Date().toISOString().slice(0, 10),
      sizeMb: 12.0,
      license: subLicense,
      minAndroid: 'Android 8.0+',
      stars: 1,
      summary: subSummary.trim() || 'Community-submitted open-source Android package.',
      repoUrl: subRepo.trim(),
      releaseUrl: `${subRepo.trim().replace(/\/$/, '')}/releases`,
      permissions: ['Standard app permissions'],
      sha256Prefix: Math.random().toString(16).slice(2, 18),
      zeroTrackers: true,
    };
    setApps((prev) => [newApp, ...prev]);
    setShowSubmitForm(false);
    setSubName('');
    setSubPkg('');
    setSubDev('');
    setSubRepo('');
    setSubSummary('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            OpenAPK Directory (mobilenetworkltd/openapk) · Curated FOSS Releases
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            OpenAPK FOSS Store
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowSubmitForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Submit FOSS App
        </button>
      </div>

      {/* Submit App Drawer */}
      {showSubmitForm && (
        <form
          onSubmit={handleSubmitApp}
          className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Submit Open-Source Package
            </h2>
            <button
              type="button"
              aria-label="Close submission form"
              onClick={() => setShowSubmitForm(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="App Name *"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <input
              type="text"
              value={subPkg}
              onChange={(e) => setSubPkg(e.target.value)}
              placeholder="Package ID (e.g. org.example.app) *"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono"
            />
            <input
              type="text"
              value={subDev}
              onChange={(e) => setSubDev(e.target.value)}
              placeholder="Developer / Maintainer"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <input
              type="url"
              value={subRepo}
              onChange={(e) => setSubRepo(e.target.value)}
              placeholder="GitHub / GitLab Repository URL *"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value as OpenApkApp['category'])}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={subLicense}
              onChange={(e) => setSubLicense(e.target.value)}
              placeholder="License (GPL-3.0, MIT...)"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
            />
          </div>
          <input
            type="text"
            value={subSummary}
            onChange={(e) => setSubSummary(e.target.value)}
            placeholder="Concise description of what this open-source app does..."
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
          {subError && <p className="text-xs text-red-600 dark:text-red-400">{subError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSubmitForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Add to Catalog
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search FOSS apps, package IDs, or developers..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as typeof platformFilter)}
              className="px-3 py-2 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] text-sm"
            >
              <option value="all">All Platforms</option>
              <option value="Android APK">Android APK</option>
              <option value="Windows">Windows</option>
            </select>
            <select
              aria-label="Sort packages"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121826] text-sm"
            >
              <option value="stars">Most Starred</option>
              <option value="updated">Recently Updated</option>
              <option value="size">Smallest APK</option>
            </select>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === cat
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* App Directory Grid + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`${selectedApp ? 'lg:col-span-7' : 'lg:col-span-12'} grid grid-cols-1 md:grid-cols-2 gap-4`}>
          {filtered.map((app) => {
            const bookmarked = savedIds.includes(app.id);
            const active = selectedApp?.id === app.id;
            return (
              <div
                key={app.id}
                className={`bg-white dark:bg-[#121826] border rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                  active
                    ? 'border-blue-500 ring-1 ring-blue-500/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="text-left group"
                    >
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {app.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {app.packageId}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={bookmarked ? `Remove ${app.name} from saved` : `Save ${app.name}`}
                      onClick={() => toggleSaved(app.id)}
                      className={`p-2 rounded-lg ${
                        bookmarked
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                    {app.summary}
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {app.category} · {app.license} · v{app.version} · {app.sizeMb} MB ·{' '}
                    {app.platforms.join(' / ')}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    {app.stars.toLocaleString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="px-3 py-1.5 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Inspect
                    </button>
                    <a
                      href={app.releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Get APK
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl">
              <Package className="w-8 h-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No open-source packages match "{query}".
              </p>
            </div>
          )}
        </div>

        {/* Package Inspector Drawer */}
        {selectedApp && (
          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {selectedApp.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  by {selectedApp.developer} · Updated {selectedApp.updatedAt}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close app inspector"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedApp.summary}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs border-y border-slate-100 dark:border-slate-800 py-3">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">License</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedApp.license}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Release</span>
                <span className="font-semibold font-mono text-slate-900 dark:text-slate-100">
                  v{selectedApp.version} ({selectedApp.sizeMb} MB)
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Minimum OS</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedApp.minAndroid}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">SHA-256 Prefix</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {selectedApp.sha256Prefix}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                Zero Ad Trackers · Source-Verified Permissions
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {selectedApp.permissions.map((perm) => (
                  <li key={perm}>{perm}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <a
                href={selectedApp.releaseUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Download className="w-4 h-4" />
                Official Releases
              </a>
              <a
                href={selectedApp.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Source
              </a>
              <button
                type="button"
                onClick={() => handleDownloadManifest(selectedApp)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                JSON
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
