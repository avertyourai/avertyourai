import { transformString } from '../core/matcher.js';

/**
 * Transform markup (HTML/XHTML/SVG/XML) without touching tags, attribute names,
 * comments or <script>/<style> blocks: only text between tags is changed.
 */
export function transformMarkup(src, matcher, mode) {
  let count = 0;
  // Split into tags/comments/script/style blocks vs. text.
  const tokenRe = /(<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]*>)/gi;
  const out = src.split(tokenRe).map((chunk, i) => {
    if (i % 2 === 1) return chunk; // a tag-ish token
    const r = transformString(chunk, matcher, mode);
    count += r.count;
    return r.text;
  });
  return { text: out.join(''), count };
}

export const TEXT_EXTS = ['txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'srt', 'vtt', 'tex', 'log', 'yaml', 'yml', 'rst'];
export const MARKUP_EXTS = ['html', 'htm', 'xhtml', 'xml', 'svg'];

export async function processText(file, ext, matcher, mode, onProgress) {
  const src = await file.text();
  onProgress?.(0.5);
  const r = MARKUP_EXTS.includes(ext) ? transformMarkup(src, matcher, mode) : transformString(src, matcher, mode);
  onProgress?.(1);
  return { blob: new Blob([r.text], { type: file.type || 'text/plain' }), count: r.count };
}
