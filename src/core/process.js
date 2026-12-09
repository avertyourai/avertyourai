import { buildMatcher } from './matcher.js';
import { processText, TEXT_EXTS, MARKUP_EXTS } from '../formats/text.js';
import { processZip, ZIP_EXTS } from '../formats/office.js';
import { watermarkText } from '../formats/watermark.js';

export const SUPPORTED = ['pdf', ...ZIP_EXTS, ...TEXT_EXTS, ...MARKUP_EXTS];

export function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || '');
  return m ? m[1].toLowerCase() : '';
}

/**
 * Process a File. Returns { blob, count, filename, warning }.
 * onProgress receives 0..1.
 */
export async function processFile(file, { direction, mode, strictness, watermark }, onProgress) {
  const ext = extOf(file.name);
  const matcher = buildMatcher(direction, strictness);
  const wm = watermark ? watermarkText({ direction, mode }) : null;
  let result;
  if (ext === 'pdf') {
    // pdf.js is big; only load it when someone actually drops a PDF.
    const { processPdf } = await import('../formats/pdf.js');
    result = await processPdf(file, ext, matcher, mode, onProgress, wm);
  } else if (ZIP_EXTS.includes(ext)) {
    result = await processZip(file, ext, matcher, mode, onProgress, wm);
  } else if (TEXT_EXTS.includes(ext) || MARKUP_EXTS.includes(ext) || file.type.startsWith('text/')) {
    result = await processText(file, ext, matcher, mode, onProgress);
  } else if (['doc', 'ppt', 'xls', 'rtf'].includes(ext)) {
    throw new Error(`.${ext} is a legacy format. Save it as .${ext === 'rtf' ? 'docx' : ext + 'x'} (or PDF) and try again. Compliance waits for no one.`);
  } else {
    throw new Error(`Sorry, .${ext || '???'} files are not yet subject to this Executive Order.`);
  }
  if (wm && !result.watermarked) {
    const note = 'Watermarks are only supported for PDF, Word and PowerPoint files, so this one went out unmarked.';
    result = { ...result, warning: result.warning ? `${result.warning} ${note}` : note };
  }
  const tag = direction === 'ai2si' ? 'SI-compliant' : 'AI-restored';
  const dot = file.name.lastIndexOf('.');
  const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
  const suffix = dot > 0 ? file.name.slice(dot) : '';
  return { ...result, filename: `${stem}_${tag}${suffix}` };
}
