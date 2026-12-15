import React, { useEffect, useMemo, useState } from 'react';
import {
  Rocket,
  Lock,
  QrCode,
  Copy,
  Check,
  Download,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  ExternalLink,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import {
  buildDeterministicMatrixSvg,
  buildGitReleaseCommands,
  bumpSemver,
  computeTextHashes,
  decryptAesGcm,
  encryptAesGcm,
  generateSecurePassword,
} from '../utils/swissTools';
import { triggerBlobDownload } from '../utils/pdfEngine';

interface LatestReleaseInfo {
  tag_name: string;
  name: string;
  published_at: string;
  html_url: string;
  assets: { name: string; size: number; browser_download_url: string }[];
}

const PIPELINE_FILES = [
  {
    path: '.github/workflows/release.yml',
    role: 'GitHub Actions Auto-Release CI',
    detail: 'Auto-triggers on push to main/master or v*.*.* tags to build Android .apk + Windows .exe and publish to GitHub Releases',
  },
  {
    path: 'electron/main.cjs',
    role: 'Windows Desktop Runtime',
    detail: 'Hardened Electron window shell with contextIsolation & sandbox enabled',
  },
  {
    path: 'electron-builder.yml',
    role: 'Windows NSIS + Portable Packager',
    detail: 'Outputs Arsenal NSIS setup .exe installer and standalone portable .exe binary',
  },
  {
    path: 'capacitor.config.json',
    role: 'Android APK Native Wrapper',
    detail: 'Packages dist/ into com.arsenal.suite Android .apk via Capacitor 6 & Gradle',
  },
];

export const UtilitiesReleaseModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'release' | 'vault' | 'matrix'>('release');
  const [copiedId, setCopiedId] = useState('');

  // GitHub Auto-Release Hub state
  const [repoSlug, setRepoSlug] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('arsenal_github_repo');
      if (saved && saved !== 'your-username/arsenal') return saved;
      return 'tej9079917-lgtm/Arsenal';
    } catch {
      return 'tej9079917-lgtm/Arsenal';
    }
  });
  const [version, setVersion] = useState<string>('v1.0.0');
  const [releaseNotes, setReleaseNotes] = useState<string>(
    'Automated Windows (.exe) & Android (.apk) release with VPN, APK Lab, ForgePDF, MediaVault, AppHub, Compilers, Offline AI, Cleaner & Office.'
  );
  const [checkingRelease, setCheckingRelease] = useState(false);
  const [latestRelease, setLatestRelease] = useState<LatestReleaseInfo | null>(null);
  const [releaseCheckError, setReleaseCheckError] = useState('');

  // AES-256 Vault & Hash Lab state
  const [vaultText, setVaultText] = useState('Arsenal local secret note or WireGuard backup key');
  const [vaultPassphrase, setVaultPassphrase] = useState('arsenal-local-vault-pass');
  const [vaultOutput, setVaultOutput] = useState('');
  const [vaultError, setVaultError] = useState('');

  // Password Generator state
  const [pwLen, setPwLen] = useState(20);
  const [pwOpts, setPwOpts] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  const [generatedPw, setGeneratedPw] = useState(() =>
    generateSecurePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    })
  );

  // Hash Lab state
  const [hashInput, setHashInput] = useState('Arsenal All-in-One Suite');
  const [hashes, setHashes] = useState({ sha256: '', sha512: '', base64: '' });

  // Offline Matrix & Transfer Converter state
  const [matrixPayload, setMatrixPayload] = useState('https://github.com/tej9079917-lgtm/Arsenal/releases/latest');
  const [fileSizeVal, setFileSizeVal] = useState(4.5);
  const [fileSizeUnit, setFileSizeUnit] = useState<'MB' | 'GB' | 'TB'>('GB');
  const [speedMbps, setSpeedMbps] = useState(100);

  useEffect(() => {
    try {
      localStorage.setItem('arsenal_github_repo', repoSlug);
    } catch {
      // ignore storage quota errors
    }
  }, [repoSlug]);

  useEffect(() => {
    let active = true;
    computeTextHashes(hashInput).then((res) => {
      if (active) setHashes(res);
    });
    return () => {
      active = false;
    };
  }, [hashInput]);

  const gitCommands = useMemo(
    () => buildGitReleaseCommands(repoSlug, version, releaseNotes),
    [repoSlug, version, releaseNotes]
  );

  const matrixSvg = useMemo(() => buildDeterministicMatrixSvg(matrixPayload), [matrixPayload]);
  const matrixDataUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(matrixSvg)}`,
    [matrixSvg]
  );

  const transferEta = useMemo(() => {
    const megabytes =
      fileSizeUnit === 'TB'
        ? fileSizeVal * 1024 * 1024
        : fileSizeUnit === 'GB'
          ? fileSizeVal * 1024
          : fileSizeVal;
    const megabits = megabytes * 8;
    const safeSpeed = Math.max(0.1, speedMbps);
    const totalSeconds = megabits / safeSpeed;
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = Math.round(totalSeconds % 60);
    return {
      megabytes: Math.round(megabytes * 10) / 10,
      formatted:
        hrs > 0
          ? `${hrs}h ${mins}m ${secs}s`
          : mins > 0
            ? `${mins}m ${secs}s`
            : `${secs}s`,
    };
  }, [fileSizeVal, fileSizeUnit, speedMbps]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      setCopiedId('');
    }
  };

  const handleCheckLatestRelease = async () => {
    const cleaned = repoSlug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, '');
    if (!cleaned.includes('/')) {
      setReleaseCheckError('Enter a valid GitHub repository in owner/repo format.');
      return;
    }
    setCheckingRelease(true);
    setReleaseCheckError('');
    setLatestRelease(null);
    try {
      const resp = await fetch(`https://api.github.com/repos/${cleaned}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!resp.ok) {
        throw new Error(
          resp.status === 404
            ? `No published release found yet for ${cleaned}. Push a v1.0.0 tag to trigger your first auto-release.`
            : `GitHub API returned status ${resp.status}.`
        );
      }
      const data = (await resp.json()) as LatestReleaseInfo;
      setLatestRelease(data);
    } catch (err) {
      setReleaseCheckError(
        err instanceof Error ? err.message : 'Unable to reach GitHub Releases API.'
      );
    } finally {
      setCheckingRelease(false);
    }
  };

  const handleEncrypt = async () => {
    setVaultError('');
    try {
      const cipher = await encryptAesGcm(vaultText, vaultPassphrase);
      setVaultOutput(cipher);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Encryption failed.');
    }
  };

  const handleDecrypt = async () => {
    setVaultError('');
    try {
      const source = vaultOutput.trim().startsWith('ARSENAL-AES256:')
        ? vaultOutput
        : vaultText;
      const plain = await decryptAesGcm(source, vaultPassphrase);
      setVaultOutput(plain);
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : 'Decryption failed.');
    }
  };

  const handleRegeneratePassword = (
    nextLen = pwLen,
    nextOpts = pwOpts
  ) => {
    setGeneratedPw(
      generateSecurePassword({
        length: nextLen,
        ...nextOpts,
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            GitHub Actions Auto-Release (.exe & .apk) · AES-256-GCM Vault · Offline Matrix & Converters
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            Auto-Release Hub & Security Tools
          </h1>
        </div>

        <div className="inline-flex flex-wrap p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto gap-1">
          {(
            [
              { id: 'release', label: 'GitHub Auto-Release', icon: Rocket },
              { id: 'vault', label: 'AES-256 Vault & Hash', icon: Lock },
              { id: 'matrix', label: 'Matrix & Converters', icon: QrCode },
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

      {/* Sub-Tab 1: GitHub Auto-Release Manager */}
      {subTab === 'release' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            {/* Release Tag Configuration */}
            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Windows (.exe) & Android (.apk) Release Trigger
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Pushing any semantic version tag automatically compiles and publishes signed
                    installers to GitHub Releases.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="gh-repo-slug"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    GitHub Repository (owner/repo)
                  </label>
                  <input
                    id="gh-repo-slug"
                    type="text"
                    value={repoSlug}
                    onChange={(e) => setRepoSlug(e.target.value)}
                    placeholder="tej9079917-lgtm/Arsenal"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gh-release-version"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Release Tag Version
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="gh-release-version"
                      type="text"
                      value={version}
                      onChange={(e) => setVersion(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setVersion((v) => bumpSemver(v, 'patch'))}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      +Patch
                    </button>
                    <button
                      type="button"
                      onClick={() => setVersion((v) => bumpSemver(v, 'minor'))}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      +Minor
                    </button>
                    <button
                      type="button"
                      onClick={() => setVersion((v) => bumpSemver(v, 'major'))}
                      className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      +Major
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="gh-release-notes"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Release Tag Message
                </label>
                <input
                  id="gh-release-notes"
                  type="text"
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                />
              </div>

              {/* Configured Pipeline Files */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Included Repository Build & Release Files
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {PIPELINE_FILES.map((f) => (
                    <div key={f.path} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <p className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {f.path}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{f.detail}</p>
                      </div>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                        {f.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Live GitHub Releases API Check */}
            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Live GitHub Releases Feed
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Queries GitHub Releases API for <code className="font-mono">{repoSlug}</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckLatestRelease}
                  disabled={checkingRelease}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingRelease ? 'animate-spin' : ''}`} />
                  {checkingRelease ? 'Checking...' : 'Check Latest Release'}
                </button>
              </div>

              {releaseCheckError && (
                <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{releaseCheckError}</span>
                </div>
              )}

              {latestRelease && (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {latestRelease.name || latestRelease.tag_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Tag {latestRelease.tag_name} · Published{' '}
                        {new Date(latestRelease.published_at).toLocaleDateString()}
                      </p>
                    </div>
                    <a
                      href={latestRelease.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View on GitHub
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  {latestRelease.assets.length > 0 && (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {latestRelease.assets.map((asset) => (
                        <a
                          key={asset.name}
                          href={asset.browser_download_url}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 flex items-center justify-between text-xs hover:text-blue-600"
                        >
                          <span className="font-mono">{asset.name}</span>
                          <span className="text-slate-500 tabular-nums">
                            {(asset.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Git Publish Commands & Expected Artifacts */}
          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                One-Shot Release Commands
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText('git-rel', gitCommands)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600"
                >
                  {copiedId === 'git-rel' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'git-rel' ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerBlobDownload(
                      `#!/usr/bin/env bash\nset -e\n${gitCommands}\n`,
                      `release-arsenal-${version}.sh`,
                      'text/x-shellscript'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .sh
                </button>
              </div>
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] leading-5 overflow-x-auto whitespace-pre-wrap break-all">
              {gitCommands}
            </pre>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Auto-Built Release Artifacts ({version})
              </p>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                <li>· Arsenal-Setup-{version.replace(/^v/, '')}.exe (Windows x64 NSIS)</li>
                <li>· Arsenal-Portable-{version.replace(/^v/, '')}.exe (Windows Portable)</li>
                <li>· Arsenal-{version}-android.apk (Android Universal APK)</li>
                <li>· SHA256SUMS.txt (Verified Checksums)</li>
              </ul>
              <p className="text-slate-500 dark:text-slate-400 pt-1">
                Optional: Add <code className="font-mono">ANDROID_KEYSTORE_BASE64</code>,{' '}
                <code className="font-mono">ANDROID_KEYSTORE_PASSWORD</code>,{' '}
                <code className="font-mono">ANDROID_KEY_ALIAS</code>, and{' '}
                <code className="font-mono">ANDROID_KEY_PASSWORD</code> in GitHub Repository
                Secrets for production-signed release APKs (otherwise an installable APK is built
                automatically).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: AES-256-GCM Vault, Password Generator & Hash Lab */}
      {subTab === 'vault' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* AES-256-GCM Encrypt/Decrypt */}
          <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                AES-256-GCM Offline Vault (PBKDF2 100k)
              </h2>
            </div>

            <div>
              <label
                htmlFor="vault-plaintext"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Message or ARSENAL-AES256 Ciphertext
              </label>
              <textarea
                id="vault-plaintext"
                rows={4}
                value={vaultText}
                onChange={(e) => setVaultText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="vault-passphrase"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Passphrase
              </label>
              <input
                id="vault-passphrase"
                type="text"
                value={vaultPassphrase}
                onChange={(e) => setVaultPassphrase(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleEncrypt}
                className="px-4 py-2.5 min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Encrypt AES-256
              </button>
              <button
                type="button"
                onClick={handleDecrypt}
                className="px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
              >
                Decrypt Payload
              </button>
            </div>

            {vaultError && (
              <p className="text-xs text-red-600 dark:text-red-400">{vaultError}</p>
            )}

            {vaultOutput && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Vault Result
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('vault-out', vaultOutput)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600"
                  >
                    {copiedId === 'vault-out' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === 'vault-out' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre
                  data-testid="vault-output"
                  className="p-3 rounded-lg bg-slate-950 text-slate-200 font-mono text-xs break-all whitespace-pre-wrap"
                >
                  {vaultOutput}
                </pre>
              </div>
            )}
          </div>

          {/* Password Generator & Live Hash Lab */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  CSPRNG Password Generator
                </h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {generatedPw.entropyBits} bits
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs break-all flex items-center justify-between gap-2">
                <span>{generatedPw.password}</span>
                <button
                  type="button"
                  onClick={() => copyText('pw', generatedPw.password)}
                  className="text-slate-400 hover:text-white shrink-0"
                  aria-label="Copy generated password"
                >
                  {copiedId === 'pw' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-400">Length</span>
                  <span className="font-mono font-semibold tabular-nums">{pwLen} chars</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={48}
                  value={pwLen}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setPwLen(n);
                    handleRegeneratePassword(n, pwOpts);
                  }}
                  className="w-full accent-blue-600"
                />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(
                    [
                      { k: 'uppercase', label: 'A–Z' },
                      { k: 'lowercase', label: 'a–z' },
                      { k: 'numbers', label: '0–9' },
                      { k: 'symbols', label: 'Symbols' },
                    ] as const
                  ).map((o) => (
                    <label
                      key={o.k}
                      className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={pwOpts[o.k]}
                        onChange={(e) => {
                          const next = { ...pwOpts, [o.k]: e.target.checked };
                          setPwOpts(next);
                          handleRegeneratePassword(pwLen, next);
                        }}
                        className="accent-blue-600"
                      />
                      {o.label}
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleRegeneratePassword()}
                  className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Regenerate Password
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                SHA-256 / SHA-512 / Base64 Lab
              </h2>
              <input
                type="text"
                value={hashInput}
                onChange={(e) => setHashInput(e.target.value)}
                placeholder="Type text to hash..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
              />
              <div className="space-y-2 text-[11px] font-mono">
                <div>
                  <span className="text-slate-500">SHA-256:</span>
                  <p className="text-slate-900 dark:text-slate-200 break-all">{hashes.sha256}</p>
                </div>
                <div>
                  <span className="text-slate-500">Base64:</span>
                  <p className="text-slate-900 dark:text-slate-200 break-all">{hashes.base64}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Offline Matrix Generator & Transfer Calculator */}
      {subTab === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Offline Matrix SVG Badge Generator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate crisp vector matrix codes locally for release links, Wi-Fi strings, or device
              tokens with zero external API calls.
            </p>
            <input
              type="text"
              value={matrixPayload}
              onChange={(e) => setMatrixPayload(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
            />
            <div className="flex flex-col sm:flex-row items-center gap-5 pt-2">
              <img
                src={matrixDataUrl}
                alt="Generated Offline Matrix SVG"
                className="w-36 h-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2 shrink-0"
              />
              <div className="space-y-2 text-xs">
                <p className="text-slate-600 dark:text-slate-300">
                  Deterministic vector matrix generated completely in-browser. Export as scalable
                  SVG for documentation or release cards.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    triggerBlobDownload(matrixSvg, 'arsenal-matrix.svg', 'image/svg+xml')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .SVG
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Download & Storage Transfer Estimator
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  File / Model Size
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={0.1}
                    step={0.5}
                    value={fileSizeVal}
                    onChange={(e) => setFileSizeVal(Math.max(0.1, Number(e.target.value) || 0.1))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                  />
                  <select
                    aria-label="File size unit"
                    value={fileSizeUnit}
                    onChange={(e) => setFileSizeUnit(e.target.value as 'MB' | 'GB' | 'TB')}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold"
                  >
                    <option value="MB">MB</option>
                    <option value="GB">GB</option>
                    <option value="TB">TB</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Connection Speed (Mbps)
                </label>
                <input
                  type="number"
                  min={1}
                  step={10}
                  value={speedMbps}
                  onChange={(e) => setSpeedMbps(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Estimated Transfer Time</p>
                <p className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {transferEta.formatted}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Binary Payload</p>
                <p className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {transferEta.megabytes.toLocaleString()} MB
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
