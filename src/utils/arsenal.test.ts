import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCell,
  exportSheetToCSV,
  parseCSVToSheet,
  type SheetCells,
} from './spreadsheet';
import { buildYtDlpCommand, detectMediaPlatform, generateSealScript } from './sealCommand';
import { executeCode } from './codeRunner';
import {
  calculateCleanerSummary,
  classifyLocalFolder,
  DEFAULT_RESIDUE_ITEMS,
  generateCleanupScript,
} from './cleaner';
import {
  generateSamplePdf,
  inspectPdfBytes,
  parsePageRange,
  splitPdf,
  watermarkPdf,
} from './pdfEngine';

test('spreadsheet evaluates SUM, AVERAGE, IF, arithmetic, and detects errors', () => {
  const cells: SheetCells = {
    A1: { raw: '10' },
    A2: { raw: '20' },
    A3: { raw: '30' },
    A4: { raw: '=SUM(A1:A3)' },
    A5: { raw: '=AVERAGE(A1:A3)' },
    A6: { raw: '=IF(A4>50, "Over", "Under")' },
    A7: { raw: '=A1/0' },
    B1: { raw: '=B2' },
    B2: { raw: '=B1' },
  };

  assert.equal(evaluateCell('A4', cells), 60);
  assert.equal(evaluateCell('A5', cells), 20);
  assert.equal(evaluateCell('A6', cells), 'Over');
  assert.equal(evaluateCell('A7', cells), '#DIV/0!');
  assert.equal(evaluateCell('B1', cells), '#CYCLE!');

  const csv = exportSheetToCSV(cells, 2, 4);
  const reparsed = parseCSVToSheet(csv);
  assert.equal(reparsed['A4']?.raw, '60');
});

test('mediavault command builder produces accurate yt-dlp flags and platform scripts', () => {
  assert.equal(detectMediaPlatform('https://youtu.be/abc123').name, 'YouTube');
  assert.equal(detectMediaPlatform('not a url!').supported, false);

  const cmd = buildYtDlpCommand({
    url: 'https://www.youtube.com/watch?v=test123',
    mode: 'audio',
    videoFormat: 'mp4',
    videoQuality: '1080',
    audioFormat: 'mp3',
    audioBitrate: '320K',
    embedMetadata: true,
    embedThumbnail: true,
    embedSubtitles: false,
    subtitleLang: 'en',
    downloadPlaylist: false,
    playlistRange: '',
    useAria2c: true,
    aria2cConnections: 16,
    sponsorBlock: true,
    outputTemplate: '%(title)s.%(ext)s',
    targetPlatform: 'android',
  });

  assert.ok(cmd.includes('-x --audio-format mp3 --audio-quality 320K'));
  assert.ok(cmd.includes('--embed-metadata --embed-thumbnail'));
  assert.ok(cmd.includes('--downloader aria2c'));
  assert.ok(cmd.includes('/storage/emulated/0/Download/Arsenal'));

  const winScript = generateSealScript({
    url: 'https://vimeo.com/12345',
    mode: 'video',
    videoFormat: 'mkv',
    videoQuality: '1080',
    audioFormat: 'mp3',
    audioBitrate: '192K',
    embedMetadata: true,
    embedThumbnail: false,
    embedSubtitles: true,
    subtitleLang: 'en',
    downloadPlaylist: true,
    playlistRange: '1-5',
    useAria2c: false,
    aria2cConnections: 8,
    sponsorBlock: false,
    outputTemplate: '%(title)s.%(ext)s',
    targetPlatform: 'windows',
  });
  assert.equal(winScript.filename, 'arsenal-mediavault-download.bat');
  assert.ok(winScript.content.includes('--playlist-items 1-5'));
  assert.ok(winScript.content.includes('--merge-output-format mkv'));
});

test('code runner executes JavaScript, TypeScript, Python, SQL, and C offline', () => {
  const jsRes = executeCode('javascript', 'console.log(6 * 7);');
  assert.equal(jsRes.exitCode, 0);
  assert.deepEqual(jsRes.stdout, ['42']);

  const tsRes = executeCode(
    'typescript',
    'const add = (a: number, b: number): number => a + b;\nconsole.log(add(15, 27));'
  );
  assert.equal(tsRes.exitCode, 0);
  assert.deepEqual(tsRes.stdout, ['42']);

  const pyRes = executeCode('python', 'nums = [1, 2, 3, 4]\nprint(sum(nums))');
  assert.equal(pyRes.exitCode, 0);
  assert.deepEqual(pyRes.stdout, ['10']);

  const sqlRes = executeCode(
    'sql',
    "CREATE TABLE items (name TEXT, qty INT); INSERT INTO items VALUES ('Pen', 5); INSERT INTO items VALUES ('Book', 12); SELECT name FROM items WHERE qty > 10;"
  );
  assert.equal(sqlRes.exitCode, 0);
  assert.deepEqual(sqlRes.sqlTable?.rows, [['Book']]);

  const cRes = executeCode(
    'c',
    '#include <stdio.h>\nint main() { int x = 9; printf("Val=%d\\n", x * 2); return 0; }'
  );
  assert.equal(cRes.exitCode, 0);
  assert.deepEqual(cRes.stdout, ['Val=18']);

  const badRes = executeCode('javascript', 'function broken( {');
  assert.equal(badRes.exitCode, 1);
  assert.ok(badRes.diagnostics.length > 0);
});

test('residue cleaner classifies hidden folders and generates safe platform scripts', () => {
  const summary = calculateCleanerSummary(DEFAULT_RESIDUE_ITEMS);
  assert.ok(summary.totalReclaimableBytes > 0);
  assert.ok(summary.hiddenCount > 0);

  assert.equal(classifyLocalFolder('.git', 10, 5000).safety, 'protected');
  assert.equal(classifyLocalFolder('.thumbnails', 50, 20000).safety, 'safe');
  assert.equal(classifyLocalFolder('empty_dir', 0, 0).category, 'empty-dir');

  const psScript = generateCleanupScript(DEFAULT_RESIDUE_ITEMS.filter((i) => i.platform === 'windows'), 'windows');
  assert.equal(psScript.filename, 'arsenal-windows-cleanup.ps1');
  assert.ok(!psScript.content.includes('.ssh'));
});

test('forgepdf engine generates, inspects, watermarks, and splits PDFs client-side', async () => {
  assert.deepEqual(parsePageRange('1-2, 4', 5), [0, 1, 3]);

  const sample = await generateSamplePdf();
  const info = await inspectPdfBytes(sample.bytes, sample.name);
  assert.equal(info.pageCount, 3);

  const watermarked = await watermarkPdf(sample.bytes, 'CONFIDENTIAL');
  assert.ok(watermarked.byteLength > 0);

  const splitBytes = await splitPdf(sample.bytes, '1-2');
  const splitInfo = await inspectPdfBytes(splitBytes, 'split.pdf');
  assert.equal(splitInfo.pageCount, 2);
});
