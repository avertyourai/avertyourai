// PDF: render each page with pdf.js, paint black boxes (or white-out + new text)
// over matches, then rebuild a PDF from the page images with pdf-lib.
//
// Flattening to images means redaction is *real*: the original text is gone
// from the output, not just hidden under a rectangle. The trade-off is that the
// output text is no longer selectable and files get bigger. For satire, fine.
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { findMatches } from '../core/matcher.js';
import { drawCanvasWatermark } from './watermark.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Keep canvases modest so phones don't run out of memory.
const MAX_CANVAS_PX = 1800;

// Measure substrings so boxes land on the right letters in proportional fonts.
const measureCtx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
function fraction(str, i, family, bold) {
  if (i <= 0) return 0;
  if (i >= str.length) return 1;
  const fam = !family || family === 'sans-serif' ? 'Helvetica, Arial, sans-serif' : family;
  measureCtx.font = `${bold ? 'bold ' : ''}100px ${fam}`;
  const total = measureCtx.measureText(str).width;
  return total ? measureCtx.measureText(str.slice(0, i)).width / total : i / str.length;
}

export async function processPdf(file, ext, matcher, mode, onProgress, watermark) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
  const out = await PDFDocument.create();
  let count = 0;
  let sawText = false;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(2, MAX_CANVAS_PX / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const content = await page.getTextContent();
    const items = content.items.filter((it) => typeof it.str === 'string');
    if (items.some((it) => it.str.trim())) sawText = true;

    // Concatenate item strings, remembering where each one starts.
    let joined = '';
    const spans = [];
    for (const it of items) {
      spans.push({ it, start: joined.length, end: joined.length + it.str.length });
      joined += it.str;
      if (it.hasEOL) joined += ' ';
    }

    const matches = findMatches(joined, matcher);
    count += matches.length;

    for (const m of matches) {
      const segs = [];
      for (const s of spans) {
        if (s.end <= m.start || s.start >= m.end || !s.it.str.length) continue;
        const a = Math.max(m.start, s.start) - s.start;
        const b = Math.min(m.end, s.end) - s.start;
        const tx = pdfjsLib.Util.transform(viewport.transform, s.it.transform);
        const fontH = Math.hypot(tx[2], tx[3]) || 10 * scale;
        const w = (s.it.width || 0) * scale;
        const family = content.styles?.[s.it.fontName]?.fontFamily;
        let bold = false;
        try { bold = /bold|black|heavy/i.test(page.commonObjs.get(s.it.fontName)?.name || ''); } catch { /* font not loaded */ }
        // a little padding absorbs font-metric mismatches between the PDF and the browser
        const pad = fontH * 0.12;
        const x0 = tx[4] + w * fraction(s.it.str, a, family, bold) - (a > 0 ? pad : 0);
        const x1 = tx[4] + w * fraction(s.it.str, b, family, bold) + (b < s.it.str.length ? pad : 0);
        segs.push({ x: x0, y: tx[5] - fontH * 0.95, w: Math.max(x1 - x0, fontH * 0.4), h: fontH * 1.2, baseline: tx[5], fontH });
      }
      if (!segs.length) continue;

      if (mode === 'redact') {
        ctx.fillStyle = '#000';
        for (const g of segs) ctx.fillRect(g.x - 1, g.y, g.w + 2, g.h);
      } else {
        ctx.fillStyle = '#fff';
        for (const g of segs) ctx.fillRect(g.x - 1, g.y, g.w + 2, g.h);
        // Put the replacement where the match started; squeeze it if needed.
        const first = segs[0];
        const sameLine = segs.filter((g) => Math.abs(g.baseline - first.baseline) < first.fontH * 0.5);
        const width = sameLine.reduce((acc, g) => acc + g.w, 0);
        ctx.fillStyle = '#b00020';
        ctx.font = `bold ${first.fontH * 0.92}px Helvetica, Arial, sans-serif`;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(m.replacement, first.x, first.baseline, Math.max(width, first.fontH));
      }
    }

    if (watermark) drawCanvasWatermark(ctx, canvas.width, canvas.height, watermark);

    const jpg = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    const img = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
    const outPage = out.addPage([base.width, base.height]);
    outPage.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });

    canvas.width = canvas.height = 0; // free memory (iOS Safari is stingy)
    page.cleanup();
    onProgress?.(p / pdf.numPages);
  }

  await pdf.destroy();
  const bytes = await out.save();
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    count,
    watermarked: !!watermark,
    warning: sawText ? null : 'This PDF has no text layer (probably a scan), so there was nothing to find. OCR is on the roadmap.',
  };
}
