import { test } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { DOMParser } from '@xmldom/xmldom';
import { buildMatcher, transformString, transformPieces, REDACT_CHAR } from '../src/core/matcher.js';
import { transformXml, processZip } from '../src/formats/office.js';
import { transformMarkup } from '../src/formats/text.js';

const run = (dir, strict, mode, s) => transformString(s, buildMatcher(dir, strict), mode).text;

test('ai2si relaxed replace', () => {
  assert.equal(run('ai2si', 'relaxed', 'replace', 'Artificial Intelligence (AI) and A.I. and AIs'),
    'Super Intelligence (SI) and S.I. and SIs');
  assert.equal(run('ai2si', 'relaxed', 'replace', 'artificial intelligence; ARTIFICIAL INTELLIGENCE; Artificial intelligence'),
    'super intelligence; SUPER INTELLIGENCE; Super intelligence');
  assert.equal(run('ai2si', 'relaxed', 'replace', 'AI-assisted, artificially intelligent'), 'SI-assisted, super intelligent');
  // relaxed leaves words alone
  assert.equal(run('ai2si', 'relaxed', 'replace', 'Hawaii said again; AIDS; ai'), 'Hawaii said again; AIDS; ai');
});

test('ai2si draconian replace', () => {
  assert.equal(run('ai2si', 'draconian', 'replace', 'Hawaii said MAIN Email'), 'Hawsii ssid MSIN Emsil');
  assert.equal(run('ai2si', 'draconian', 'replace', 'Artificial Intelligence'), 'Super Intelligence');
});

test('si2ai', () => {
  assert.equal(run('si2ai', 'relaxed', 'replace', 'Superintelligence, super-intelligent, Super Intelligence (SI)'),
    'Artificial intelligence, artificially intelligent, Artificial Intelligence (AI)');
  assert.equal(run('si2ai', 'relaxed', 'replace', 'si, mission'), 'si, mission');
  assert.equal(run('si2ai', 'draconian', 'replace', 'mission business'), 'misaion buainess');
});

test('redact keeps length', () => {
  const out = run('ai2si', 'relaxed', 'redact', 'The AI plan');
  assert.equal(out, `The ${REDACT_CHAR.repeat(2)} plan`);
});

test('pieces: match across runs', () => {
  const m = buildMatcher('ai2si', 'relaxed');
  const r = transformPieces(['Our Artificial ', 'Intelligence', ' plan'], m, 'replace');
  assert.deepEqual(r.pieces, ['Our Super Intelligence', '', ' plan']);
  const r2 = transformPieces(['Our Artificial ', 'Intelligence', ' plan'], m, 'redact');
  assert.equal(r2.pieces.join('').length, 'Our Artificial Intelligence plan'.length);
});

test('markup: tags untouched', () => {
  const m = buildMatcher('ai2si', 'draconian');
  const r = transformMarkup('<main class="ai"><p>Hawaii AI</p></main>', m, 'replace');
  assert.equal(r.text, '<main class="ai"><p>Hawsii SI</p></main>');
});

test('docx XML round trip', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:r><w:t>Our artificial </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>intelligence</w:t></w:r><w:r><w:t xml:space="preserve"> (AI) plan</w:t></w:r></w:p>
<w:p><w:r><w:instrText>HYPERLINK "mailto:ai@x.gov"</w:instrText></w:r></w:p>
</w:body></w:document>`;
  const r = transformXml(xml, 'ooxml', buildMatcher('ai2si', 'draconian'), 'replace');
  assert.equal(r.count, 2);
  assert.ok(r.xml.startsWith('<?xml'));
  assert.match(r.xml, /Our super intelligence<\/w:t>/);
  assert.match(r.xml, /\(SI\) plan/);
  assert.match(r.xml, /mailto:ai@x\.gov/); // field codes untouched
});

test('xlsx shared strings', async () => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<Types/>');
  zip.file('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>AI budget</t></si></sst>');
  const buf = await zip.generateAsync({ type: 'uint8array' });
  const file = { name: 'x.xlsx', type: '', arrayBuffer: async () => buf.buffer };
  const r = await processZip(file, 'xlsx', buildMatcher('ai2si', 'relaxed'), 'replace');
  assert.equal(r.count, 1);
  const out = await JSZip.loadAsync(await r.blob.arrayBuffer());
  assert.match(await out.file('xl/sharedStrings.xml').async('string'), /SI budget/);
});

test('hallucination picks words at random, whatever they are', () => {
  const seq = [0.01, 0.9, 0.01, 0.9, 0.9];
  let i = 0;
  const m = buildMatcher('ai2si', 'hallucination', () => seq[i++ % seq.length]);
  assert.equal(transformString('the quick brown fox jumps', m, 'replace').text, 'SI quick SI fox jumps');
  i = 0;
  assert.equal(transformString('the quick brown fox jumps', m, 'redact').text, `${REDACT_CHAR.repeat(3)} quick ${REDACT_CHAR.repeat(5)} fox jumps`);
});

test('watermark text', async () => {
  const { watermarkText } = await import('../src/formats/watermark.js');
  assert.equal(watermarkText({ direction: 'ai2si', mode: 'replace' }), 'COMPLIANT');
  assert.equal(watermarkText({ direction: 'si2ai', mode: 'replace' }), 'BANNED');
  assert.equal(watermarkText({ direction: 'ai2si', mode: 'redact' }), 'REDACTED');
  assert.equal(watermarkText({ direction: 'si2ai', mode: 'redact' }), 'REDACTED');
});

test('docx watermark: creates a header when missing, reuses an existing one', async () => {
  const { watermarkDocx } = await import('../src/formats/watermark.js');
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const mk = async (withHeader) => {
    const z = new JSZip();
    z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="x"></Types>');
    z.file('word/_rels/document.xml.rels', `<?xml version="1.0"?><Relationships xmlns="x">${withHeader ? '<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ''}</Relationships>`);
    z.file('word/document.xml', `<w:document ${W}><w:body><w:p><w:r><w:t>hi</w:t></w:r></w:p><w:sectPr>${withHeader ? '<w:headerReference w:type="default" r:id="rId9"/>' : ''}</w:sectPr></w:body></w:document>`);
    if (withHeader) z.file('word/header1.xml', `<w:hdr ${W}><w:p/></w:hdr>`);
    return z;
  };
  for (const withHeader of [false, true]) {
    const z = await mk(withHeader);
    assert.equal(await watermarkDocx(z, 'BANNED'), true);
    const hdr = await z.file(withHeader ? 'word/header1.xml' : 'word/headerWm1.xml').async('string');
    assert.match(hdr, /string="BANNED"/);
    assert.match(hdr, /xmlns:v=/);
    const doc = await z.file('word/document.xml').async('string');
    assert.match(doc, /headerReference/);
    new DOMParser().parseFromString(hdr, 'text/xml');
  }
});

test('pptx watermark adds a shape to every slide', async () => {
  const { watermarkPptx } = await import('../src/formats/watermark.js');
  const z = new JSZip();
  z.file('ppt/presentation.xml', '<p:presentation><p:sldSz cx="12192000" cy="6858000"/></p:presentation>');
  z.file('ppt/slides/slide1.xml', '<p:sld><p:cSld><p:spTree></p:spTree></p:cSld></p:sld>');
  z.file('ppt/slides/slide2.xml', '<p:sld><p:cSld><p:spTree></p:spTree></p:cSld></p:sld>');
  assert.equal(await watermarkPptx(z, 'REDACTED'), true);
  for (const n of [1, 2]) assert.match(await z.file(`ppt/slides/slide${n}.xml`).async('string'), /<a:t>REDACTED<\/a:t>/);
});
