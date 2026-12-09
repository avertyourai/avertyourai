// Diagonal page watermarks: PDF (drawn on the page canvas), DOCX (header VML,
// the same thing Word's Design > Watermark makes) and PPTX (rotated text box).

/** The watermark text for the chosen options. */
export function watermarkText({ direction, mode }) {
  if (mode === 'redact') return 'REDACTED';
  return direction === 'ai2si' ? 'COMPLIANT' : 'BANNED';
}

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** PDF: paint onto a page canvas. */
export function drawCanvasWatermark(ctx, w, h, text) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.atan2(h, w) * 0.9);
  ctx.font = 'bold 100px Helvetica, Arial, sans-serif';
  const target = Math.hypot(w, h) * 0.72;
  const size = (100 * target) / ctx.measureText(text).width;
  ctx.font = `bold ${size}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(150,150,150,0.32)';
  ctx.fillText(text, 0, 0);
  ctx.lineWidth = Math.max(2, size / 40);
  ctx.strokeStyle = 'rgba(110,110,110,0.32)';
  ctx.strokeText(text, 0, 0);
  ctx.restore();
}

// ---- DOCX -----------------------------------------------------------------
const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const HEADER_REL = `${R_NS}/header`;
const HEADER_CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml';

function vmlParagraph(text, n) {
  const t = esc(text);
  const width = Math.min(520, Math.max(220, text.length * 52));
  return `<w:p><w:pPr><w:pStyle w:val="Header"/></w:pPr><w:r><w:rPr><w:noProof/></w:rPr><w:pict>` +
    `<v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e">` +
    `<v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/><v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/><v:f eqn="if @0 @4 21600"/><v:f eqn="mid @5 @6"/><v:f eqn="mid @8 @5"/><v:f eqn="mid @7 @8"/><v:f eqn="mid @6 @7"/><v:f eqn="sum @6 0 @5"/></v:formulas>` +
    `<v:path textpathok="t" o:connecttype="custom" o:connectlocs="@9,0;@10,10800;@11,21600;@12,10800" o:connectangles="270,180,90,0"/>` +
    `<v:textpath on="t" fitshape="t"/><v:handles><v:h position="#0,bottomRight" xrange="6629,14971"/></v:handles><o:lock v:ext="edit" text="t" shapetype="t"/></v:shapetype>` +
    `<v:shape id="PowerPlusWaterMarkObject${n}" o:spid="_x0000_s${2048 + n}" type="#_x0000_t136" ` +
    `style="position:absolute;margin-left:0;margin-top:0;width:${width}pt;height:${Math.round(width / Math.max(text.length, 4) * 1.6)}pt;rotation:315;z-index:-251658240;` +
    `mso-position-horizontal:center;mso-position-horizontal-relative:margin;mso-position-vertical:center;mso-position-vertical-relative:margin" ` +
    `o:allowincell="f" fillcolor="silver" stroked="f"><v:fill opacity=".5"/><v:textpath style="font-family:&quot;Calibri&quot;;font-size:1pt" string="${t}"/></v:shape>` +
    `</w:pict></w:r></w:p>`;
}

function injectIntoHeader(xml, text, n) {
  let out = xml;
  const root = /<w:hdr\b[^>]*>/.exec(out);
  if (!root) return xml;
  let open = root[0];
  if (!/xmlns:v=/.test(open)) open = open.replace(/>$/, ' xmlns:v="urn:schemas-microsoft-com:vml">');
  if (!/xmlns:o=/.test(open)) open = open.replace(/>$/, ' xmlns:o="urn:schemas-microsoft-com:office:office">');
  out = out.replace(root[0], open);
  if (/<w:hdr\b[^>]*\/>/.test(out)) return out.replace(/<w:hdr\b([^>]*)\/>/, `<w:hdr$1>${vmlParagraph(text, n)}</w:hdr>`);
  return out.replace(/<\/w:hdr>/, `${vmlParagraph(text, n)}</w:hdr>`);
}

const newHeaderXml = () =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:hdr xmlns:w="${W_NS}" xmlns:r="${R_NS}" ` +
  `xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><w:p><w:pPr><w:pStyle w:val="Header"/></w:pPr></w:p></w:hdr>`;

export async function watermarkDocx(zip, text) {
  const docFile = zip.file('word/document.xml');
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (!docFile || !relsFile) return false;
  let doc = await docFile.async('string');
  let rels = await relsFile.async('string');
  let ct = await zip.file('[Content_Types].xml').async('string');

  const relTarget = new Map(); // rId -> header path
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[0])?.[1];
    const type = /\bType="([^"]+)"/.exec(m[0])?.[1];
    const target = /\bTarget="([^"]+)"/.exec(m[0])?.[1];
    if (id && type === HEADER_REL && target) relTarget.set(id, 'word/' + target.replace(/^\/?(word\/)?/, ''));
  }
  const usedIds = new Set([...rels.matchAll(/\bId="([^"]+)"/g)].map((m) => m[1]));
  let serial = 0;
  const freshId = () => { let id; do { id = `rIdWm${++serial}`; } while (usedIds.has(id)); usedIds.add(id); return id; };

  const targets = new Set();
  // Every section needs a default header; create one where it is missing.
  const sectRe = /<w:sectPr\b[^>]*?(?:\/>|>[\s\S]*?<\/w:sectPr>)/g;
  let sections = [...doc.matchAll(sectRe)].map((m) => m[0]);
  if (!sections.length) {
    doc = doc.replace(/<\/w:body>/, '<w:sectPr/></w:body>');
    sections = ['<w:sectPr/>'];
  }
  let created = 0;
  for (const sect of sections) {
    const refs = [...sect.matchAll(/<w:headerReference\b[^>]*>/g)].map((m) => m[0]);
    const hasDefault = refs.some((r) => /w:type="default"/.test(r));
    refs.forEach((r) => { const id = /r:id="([^"]+)"/.exec(r)?.[1]; if (relTarget.has(id)) targets.add(relTarget.get(id)); });
    if (!hasDefault) {
      const id = freshId();
      const path = `word/headerWm${++created}.xml`;
      zip.file(path, newHeaderXml());
      rels = rels.replace(/<\/Relationships>/, `<Relationship Id="${id}" Type="${HEADER_REL}" Target="headerWm${created}.xml"/></Relationships>`);
      ct = ct.replace(/<\/Types>/, `<Override PartName="/${path}" ContentType="${HEADER_CT}"/></Types>`);
      targets.add(path);
      const ref = `<w:headerReference w:type="default" r:id="${id}"/>`;
      let fixed = sect;
      if (/^<w:sectPr\b[^>]*\/>$/.test(sect)) fixed = sect.replace(/\s*\/>$/, `>${ref}</w:sectPr>`);
      else fixed = sect.replace(/(<w:sectPr\b[^>]*>)/, `$1${ref}`);
      // r: prefix must be declared on the root
      doc = doc.replace(sect, () => fixed);
    }
  }
  if (!/<w:document\b[^>]*xmlns:r=/.test(doc)) doc = doc.replace(/<w:document\b/, `<w:document xmlns:r="${R_NS}"`);

  let n = 0;
  for (const path of targets) {
    const f = zip.file(path);
    if (!f) continue;
    zip.file(path, injectIntoHeader(await f.async('string'), text, ++n));
  }
  zip.file('word/document.xml', doc);
  zip.file('word/_rels/document.xml.rels', rels);
  zip.file('[Content_Types].xml', ct);
  return n > 0;
}

// ---- PPTX -----------------------------------------------------------------
export async function watermarkPptx(zip, text) {
  const pres = await zip.file('ppt/presentation.xml')?.async('string');
  const sz = pres && /<p:sldSz\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/.exec(pres);
  const cx = sz ? +sz[1] : 9144000;
  const cy = sz ? +sz[2] : 6858000;
  const widthPt = (cx * 0.8) / 12700;
  const fontSz = Math.max(1000, Math.min(20000, Math.round((widthPt / (text.length * 0.7)) * 100)));
  const shape = (id) =>
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Watermark"/><p:cNvSpPr txBox="1"/><p:nvPr userDrawn="1"/></p:nvSpPr>` +
    `<p:spPr><a:xfrm rot="18900000"><a:off x="${Math.round(cx * 0.05)}" y="${Math.round(cy * 0.3)}"/><a:ext cx="${Math.round(cx * 0.9)}" cy="${Math.round(cy * 0.4)}"/></a:xfrm>` +
    `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="none" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="${fontSz}" b="1">` +
    `<a:solidFill><a:srgbClr val="999999"><a:alpha val="40000"/></a:srgbClr></a:solidFill></a:rPr><a:t>${esc(text)}</a:t></a:r></a:p></p:txBody></p:sp>`;
  let n = 0;
  for (const name of Object.keys(zip.files)) {
    if (!/^ppt\/slides\/slide\d+\.xml$/.test(name)) continue;
    const xml = await zip.file(name).async('string');
    if (!xml.includes('</p:spTree>')) continue;
    zip.file(name, xml.replace('</p:spTree>', shape(90000 + n) + '</p:spTree>'));
    n++;
  }
  return n > 0;
}
