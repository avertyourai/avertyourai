// Zip-based document formats: DOCX, PPTX, XLSX (OOXML), ODT/ODP/ODS (OpenDocument), EPUB.
// We edit the XML text nodes directly, grouping them by paragraph so that a
// phrase split across formatting runs ("Artificial <b>Intelligence</b>") is
// still caught.
import JSZip from 'jszip';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { transformPieces } from '../core/matcher.js';
import { transformMarkup } from './text.js';
import { watermarkDocx, watermarkPptx } from './watermark.js';

const OOXML_TEXT = new Set(['t']); // w:t, a:t, and spreadsheet <t>
const OOXML_PARA = new Set(['p', 'si', 'is']); // w:p, a:p, sharedString item, inline string
const ODF_PARA = new Set(['p', 'h']); // text:p, text:h

const KIND = {
  docx: { family: 'ooxml', parts: [/^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/] },
  docm: { family: 'ooxml', parts: [/^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/] },
  pptx: { family: 'ooxml', parts: [/^ppt\/(slides\/slide\d+|notesSlides\/notesSlide\d+)\.xml$/] },
  xlsx: { family: 'ooxml', parts: [/^xl\/sharedStrings\.xml$/, /^xl\/worksheets\/sheet\d+\.xml$/] },
  odt: { family: 'odf', parts: [/^(content|styles)\.xml$/] },
  odp: { family: 'odf', parts: [/^(content|styles)\.xml$/] },
  ods: { family: 'odf', parts: [/^(content|styles)\.xml$/] },
  epub: { family: 'markup', parts: [/\.(x?html?|ncx)$/i] },
};

export const ZIP_EXTS = Object.keys(KIND);

function closestPara(node, paraSet, ns) {
  let n = node.parentNode;
  while (n) {
    if (n.nodeType === 1 && paraSet.has(n.localName) && (!ns || n.namespaceURI?.includes(ns))) return n;
    n = n.parentNode;
  }
  return null;
}

/** Collect text nodes grouped by paragraph. */
function collectGroups(doc, family) {
  const groups = new Map();
  const add = (para, textNode) => {
    if (!groups.has(para)) groups.set(para, []);
    groups.get(para).push(textNode);
  };
  const walk = (node) => {
    for (let c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1) {
        walk(c);
      } else if (c.nodeType === 3 || c.nodeType === 4) {
        const parent = c.parentNode;
        if (family === 'ooxml') {
          if (!OOXML_TEXT.has(parent.localName)) continue;
          add(closestPara(c, OOXML_PARA) || parent, c);
        } else {
          // OpenDocument: any text inside a text:p / text:h
          const para = closestPara(c, ODF_PARA, 'opendocument');
          if (para) add(para, c);
        }
      }
    }
  };
  walk(doc);
  return groups;
}

export function transformXml(xml, family, matcher, mode) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const groups = collectGroups(doc, family);
  let count = 0;
  for (const nodes of groups.values()) {
    const r = transformPieces(nodes.map((n) => n.data), matcher, mode);
    if (!r.count) continue;
    count += r.count;
    nodes.forEach((n, i) => {
      if (n.data === r.pieces[i]) return;
      n.data = r.pieces[i];
      if (n.nodeValue !== undefined) n.nodeValue = r.pieces[i];
      // Word drops leading/trailing spaces unless xml:space="preserve"
      if (family === 'ooxml' && n.parentNode?.localName === 't') {
        n.parentNode.setAttribute('xml:space', 'preserve');
      }
    });
  }
  if (!count) return { xml, count: 0 };
  let out = new XMLSerializer().serializeToString(doc);
  const decl = xml.match(/^\s*<\?xml[^>]*\?>/);
  if (decl && !out.startsWith('<?xml')) out = decl[0].trim() + '\n' + out;
  return { xml: out, count };
}

export async function processZip(file, ext, matcher, mode, onProgress, watermark) {
  const kind = KIND[ext];
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const names = Object.keys(zip.files).filter((n) => kind.parts.some((re) => re.test(n)));
  let count = 0;
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const xml = await zip.file(name).async('string');
    const r = kind.family === 'markup'
      ? (({ text, count }) => ({ xml: text, count }))(transformMarkup(xml, matcher, mode))
      : transformXml(xml, kind.family, matcher, mode);
    if (r.count) {
      zip.file(name, r.xml);
      count += r.count;
    }
    onProgress?.((i + 1) / names.length);
  }
  let marked = false;
  if (watermark) {
    if (ext === 'docx' || ext === 'docm') marked = await watermarkDocx(zip, watermark);
    else if (ext === 'pptx') marked = await watermarkPptx(zip, watermark);
  }
  // EPUB/ODF require the "mimetype" entry to be first and uncompressed; JSZip keeps
  // insertion order, and we re-set it to STORE to be safe.
  if (zip.files.mimetype) {
    const mt = await zip.file('mimetype').async('string');
    zip.file('mimetype', mt, { compression: 'STORE' });
  }
  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: file.type || 'application/octet-stream',
    compression: 'DEFLATE',
  });
  return { blob, count, watermarked: marked };
}
