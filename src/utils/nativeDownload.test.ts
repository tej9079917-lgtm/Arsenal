import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSampleAudioWav,
  inferFilenameFromUrl,
  sanitizeFilename,
  uint8ArrayToBase64,
} from './nativeDownload';

test('native download helpers sanitize filenames, encode base64, and infer extensions', () => {
  assert.equal(sanitizeFilename('../../evil:file?.pdf'), 'evil_file_.pdf');
  assert.equal(sanitizeFilename('  report 2026.pdf  '), 'report 2026.pdf');

  const bytes = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
  assert.equal(uint8ArrayToBase64(bytes), 'SGVsbG8=');

  assert.equal(
    inferFilenameFromUrl('https://cdn.example.com/videos/demo-clip.mp4?token=123'),
    'demo-clip.mp4'
  );
  assert.ok(inferFilenameFromUrl('https://cdn.example.com/stream', 'audio/mpeg').endsWith('.mp3'));
  assert.ok(inferFilenameFromUrl('https://cdn.example.com/doc', 'application/pdf').endsWith('.pdf'));
});

test('offline WAV sample generator produces a valid RIFF/WAVE PCM binary', () => {
  const sample = generateSampleAudioWav(1);
  assert.equal(sample.mime, 'audio/wav');
  assert.equal(sample.name, 'arsenal-offline-sample-audio.wav');
  assert.ok(sample.bytes.byteLength > 44000);

  const header = new TextDecoder().decode(sample.bytes.subarray(0, 4));
  const wave = new TextDecoder().decode(sample.bytes.subarray(8, 12));
  assert.equal(header, 'RIFF');
  assert.equal(wave, 'WAVE');
});
