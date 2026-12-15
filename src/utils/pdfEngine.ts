import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export interface PdfInspectionInfo {
  fileName: string;
  pageCount: number;
  byteLength: number;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  pageDimensions: { page: number; width: number; height: number; rotation: number }[];
}

export function parsePageRange(rangeStr: string, totalPages: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  const tokens = rangeStr
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  for (const token of tokens) {
    const dash = /^(\d+)\s*-\s*(\d+)$/.exec(token);
    if (dash) {
      const start = Math.max(1, parseInt(dash[1], 10));
      const end = Math.min(totalPages, parseInt(dash[2], 10));
      for (let p = start; p <= end; p++) {
        if (!seen.has(p - 1)) {
          seen.add(p - 1);
          result.push(p - 1);
        }
      }
    } else {
      const num = parseInt(token, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= totalPages && !seen.has(num - 1)) {
        seen.add(num - 1);
        result.push(num - 1);
      }
    }
  }
  return result;
}

export async function generateSamplePdf(): Promise<{ bytes: Uint8Array; name: string }> {
  const doc = await PDFDocument.create();
  doc.setTitle('Arsenal Technical Brief — Sample Document');
  doc.setAuthor('Arsenal PaperKnife Engine');
  doc.setSubject('Local-First Zero-Server PDF Processing');
  doc.setKeywords(['arsenal', 'paperknife', 'offline', 'pdf']);

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const pagesContent = [
    {
      heading: '01. Zero-Server Privacy Architecture',
      body: 'Every PDF transformation inside Arsenal PaperKnife executes strictly inside your device memory. Contracts, financial records, and scanned IDs never touch an external server.',
    },
    {
      heading: '02. Multi-Page Split, Merge & Reorder',
      body: 'Combine multiple reports, extract specific page ranges, rotate scanned sheets permanently, and re-serialize corrupted PDF streams completely offline on Windows and Android.',
    },
    {
      heading: '03. Electronic Signatures & Watermarks',
      body: 'Draw reusable handwritten signatures, stamp custom confidentiality watermarks, paginate headers or footers, and inspect document metadata in milliseconds.',
    },
  ];

  pagesContent.forEach((section, idx) => {
    const page = doc.addPage([595.28, 841.89]); // A4
    page.drawRectangle({
      x: 48,
      y: 742,
      width: 499,
      height: 52,
      color: rgb(0.06, 0.09, 0.16),
    });
    page.drawText('ARSENAL // PAPERKNIFE SAMPLE PDF', {
      x: 64,
      y: 762,
      size: 13,
      font: fontBold,
      color: rgb(0.97, 0.98, 1),
    });
    page.drawText(section.heading, {
      x: 48,
      y: 690,
      size: 20,
      font: fontBold,
      color: rgb(0.08, 0.12, 0.2),
    });
    page.drawText(section.body, {
      x: 48,
      y: 650,
      size: 12,
      font: fontRegular,
      color: rgb(0.25, 0.3, 0.38),
      maxWidth: 499,
      lineHeight: 19,
    });
    page.drawText(`Page ${idx + 1} of ${pagesContent.length} — Generated locally`, {
      x: 48,
      y: 48,
      size: 10,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
  });

  const bytes = await doc.save();
  return { bytes, name: 'arsenal-sample-brief.pdf' };
}

export async function inspectPdfBytes(bytes: Uint8Array, fileName: string): Promise<PdfInspectionInfo> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  return {
    fileName,
    pageCount: pages.length,
    byteLength: bytes.byteLength,
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
    pageDimensions: pages.map((p, idx) => {
      const { width, height } = p.getSize();
      return {
        page: idx + 1,
        width: Math.round(width),
        height: Math.round(height),
        rotation: p.getRotation().angle,
      };
    }),
  };
}

export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const bytes of files) {
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  return merged.save({ useObjectStreams: true });
}

export async function splitPdf(bytes: Uint8Array, rangeStr: string): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const indices = parsePageRange(rangeStr, src.getPageCount());
  if (indices.length === 0) {
    throw new Error(`No valid pages matched "${rangeStr}" (document has ${src.getPageCount()} pages).`);
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, indices);
  copied.forEach((p) => out.addPage(p));
  return out.save({ useObjectStreams: true });
}

export async function rotatePdf(bytes: Uint8Array, angle: 90 | 180 | 270): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.getPages().forEach((page) => {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  });
  return doc.save({ useObjectStreams: true });
}

export async function watermarkPdf(
  bytes: Uint8Array,
  text: string,
  opacity = 0.22,
  fontSize = 44
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  doc.getPages().forEach((page) => {
    const { width, height } = page.getSize();
    page.drawText(text || 'CONFIDENTIAL', {
      x: width * 0.18,
      y: height * 0.44,
      size: fontSize,
      font,
      color: rgb(0.15, 0.35, 0.85),
      opacity,
      rotate: degrees(35),
    });
  });
  return doc.save({ useObjectStreams: true });
}

export async function addPageNumbersToPdf(
  bytes: Uint8Array,
  position: 'bottom-center' | 'bottom-right' | 'top-right' = 'bottom-center'
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const label = `${i + 1} / ${pages.length}`;
    const textWidth = font.widthOfTextAtSize(label, 10);
    let x = (width - textWidth) / 2;
    let y = 26;
    if (position === 'bottom-right') {
      x = width - textWidth - 40;
      y = 26;
    } else if (position === 'top-right') {
      x = width - textWidth - 40;
      y = height - 32;
    }
    page.drawText(label, { x, y, size: 10, font, color: rgb(0.3, 0.35, 0.42) });
  });
  return doc.save({ useObjectStreams: true });
}

export async function embedSignatureInPdf(
  bytes: Uint8Array,
  signaturePngDataUrl: string,
  pageNumber = 1
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pngImage = await doc.embedPng(signaturePngDataUrl);
  const pages = doc.getPages();
  const targetIdx = Math.max(0, Math.min(pages.length - 1, pageNumber - 1));
  const page = pages[targetIdx];
  const dims = pngImage.scale(0.35);
  page.drawImage(pngImage, {
    x: 56,
    y: 96,
    width: Math.min(200, dims.width),
    height: Math.min(80, dims.height),
  });
  return doc.save({ useObjectStreams: true });
}

export async function updatePdfMetadata(
  bytes: Uint8Array,
  meta: { title: string; author: string; subject: string; keywords: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle(meta.title);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
  doc.setKeywords(
    meta.keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
  );
  return doc.save({ useObjectStreams: true });
}

export async function compressOrRepairPdf(bytes: Uint8Array): Promise<Uint8Array> {
  // Re-creates clean PDF structure with compressed object streams (repairs xref tables & strips incremental bloat)
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const rebuilt = await PDFDocument.create();
  const copied = await rebuilt.copyPages(src, src.getPageIndices());
  copied.forEach((p) => rebuilt.addPage(p));
  if (src.getTitle()) rebuilt.setTitle(src.getTitle()!);
  if (src.getAuthor()) rebuilt.setAuthor(src.getAuthor()!);
  return rebuilt.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function imagesToPdf(
  images: { bytes: Uint8Array; mime: string }[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const img of images) {
    const embedded = img.mime.includes('png')
      ? await doc.embedPng(img.bytes)
      : await doc.embedJpg(img.bytes);
    const page = doc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
  }
  return doc.save({ useObjectStreams: true });
}

export function triggerBlobDownload(bytes: Uint8Array | string, filename: string, mime: string) {
  const blob =
    typeof bytes === 'string'
      ? new Blob([bytes], { type: mime })
      : new Blob([bytes.buffer as ArrayBuffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
