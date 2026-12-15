function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptAesGcm(plaintext: string, passphrase: string): Promise<string> {
  if (!passphrase) throw new Error('Passphrase is required.');
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);
  const key = await deriveAesKey(passphrase, salt);
  const enc = new TextEncoder();
  const cipherBuf = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    enc.encode(plaintext)
  );
  const cipher = new Uint8Array(cipherBuf);
  const combined = new Uint8Array(salt.length + iv.length + cipher.length);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(cipher, salt.length + iv.length);
  return `ARSENAL-AES256:${toBase64(combined)}`;
}

export async function decryptAesGcm(payload: string, passphrase: string): Promise<string> {
  if (!passphrase) throw new Error('Passphrase is required.');
  const cleaned = payload.trim().replace(/^ARSENAL-AES256:/, '');
  const combined = fromBase64(cleaned);
  if (combined.length < 29) throw new Error('Invalid encrypted payload.');
  const salt = combined.slice(0, 16);
  const iv = combined.slice(16, 28);
  const cipher = combined.slice(28);
  const key = await deriveAesKey(passphrase, salt);
  try {
    const plainBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      cipher.buffer as ArrayBuffer
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('Decryption failed — incorrect passphrase or corrupted ciphertext.');
  }
}

export function generateSecurePassword(options: {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}): { password: string; entropyBits: number } {
  let pool = '';
  if (options.uppercase) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (options.lowercase) pool += 'abcdefghijklmnopqrstuvwxyz';
  if (options.numbers) pool += '0123456789';
  if (options.symbols) pool += '!@#$%^&*()-_=+[]{}:;,.?';
  if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz0123456789';

  const len = Math.max(8, Math.min(64, options.length));
  const randomVals = new Uint32Array(len);
  globalThis.crypto.getRandomValues(randomVals);

  let password = '';
  for (let i = 0; i < len; i++) {
    password += pool[randomVals[i] % pool.length];
  }
  const entropyBits = Math.round(len * Math.log2(pool.length));
  return { password, entropyBits };
}

export async function computeTextHashes(text: string): Promise<{
  sha256: string;
  sha512: string;
  base64: string;
}> {
  const bytes = new TextEncoder().encode(text);
  const [h256, h512] = await Promise.all([
    globalThis.crypto.subtle.digest('SHA-256', bytes.buffer as ArrayBuffer),
    globalThis.crypto.subtle.digest('SHA-512', bytes.buffer as ArrayBuffer),
  ]);
  const toHex = (buf: ArrayBuffer) =>
    Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return {
    sha256: toHex(h256),
    sha512: toHex(h512),
    base64: toBase64(bytes),
  };
}

export function bumpSemver(version: string, kind: 'patch' | 'minor' | 'major'): string {
  const cleaned = version.trim().replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  if (kind === 'major') return `v${parts[0] + 1}.0.0`;
  if (kind === 'minor') return `v${parts[0]}.${parts[1] + 1}.0`;
  return `v${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

export function buildGitReleaseCommands(repoSlug: string, version: string, notes: string): string {
  const tag = version.startsWith('v') ? version : `v${version}`;
  const cleanNotes = notes.replace(/"/g, '\\"') || `Release ${tag} for Windows & Android`;
  return [
    `# 1. Ensure GitHub remote is configured`,
    `git remote set-url origin https://github.com/${repoSlug || 'your-username/arsenal'}.git`,
    `# 2. Commit and push release tag to trigger .github/workflows/release.yml`,
    `git add .`,
    `git commit -m "chore(release): ${tag}"`,
    `git tag -a ${tag} -m "${cleanNotes}"`,
    `git push origin main --follow-tags`,
  ].join('\n');
}

/**
 * Generates a deterministic scannable-style 21x21 SVG matrix badge (with real QR finder patterns
 * and data hash payload) for offline local visual sharing of configs/links without external APIs.
 */
export function buildDeterministicMatrixSvg(payload: string): string {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || y === 0 || x === 6 || y === 6;
        const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[oy + y][ox + x] = border || center;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic bit stream from payload
  let seed = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    seed ^= payload.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
      if (inFinder || x === 6 || y === 6) continue;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      grid[y][x] = ((seed >>> 24) & 1) === 1;
    }
  }

  const cells: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) {
        cells.push(`<rect x="${x + 2}" y="${y + 2}" width="1" height="1" fill="#0F172A"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 4} ${size + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#FFFFFF"/>${cells.join('')}</svg>`;
}
