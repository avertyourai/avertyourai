import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/instrument-sans/700.css';
import '@fontsource/instrument-serif/400.css';
import sealUrl from './seal.svg';
import eagleSvg from './eagle.js';
import { startRain } from './rain.js';
import sampleUrl from './assets/executive-order-14434.pdf?url';
import './style.css';
import { SITE, EO_NUMBER } from './config.js';
import { processFile, SUPPORTED } from './core/process.js';

const HINTS = {
  relaxed: (s) => s.relaxedHint,
  draconian: () => 'You can’t be too careful',
  hallucination: () => 'Like the founding fathers intended',
};
const MIN_SHOW_MS = 6000; // the meme deserves at least this long on screen
const $ = (sel) => document.querySelector(sel);

document.title = SITE.title;
document.body.dataset.theme = SITE.theme;

// A-eyes keeps the circular seal; S-eyes gets the big pill-holding eagle (pills are plain art here).
const logo = SITE.id === 'si'
  ? `<span class="logo eagle-logo" aria-hidden="true">${eagleSvg.replace(/<a [^>]*>/g, '<g>').replace(/<\/a>/g, '</g>')}</span>`
  : `<img class="logo" src="${sealUrl}" alt="" width="120" height="120">`;
if (SITE.theme === 'cosmic') {
  const rain = document.createElement('canvas');
  rain.id = 'rain';
  rain.setAttribute('aria-hidden', 'true');
  document.body.prepend(rain);
  startRain(rain);
}

$('#topbar').innerHTML = `
  <div class="topbar-inner">
    ${logo}
    <h1>${SITE.title}</h1>
  </div>`;

$('#app').innerHTML = `
  <header>
    <p class="tagline">${SITE.tagline}</p>
  </header>

  <main>
    <section class="controls" aria-label="Options">
      <fieldset class="seg">
        <legend>Mode</legend>
        <label><input type="radio" name="mode" value="redact" checked><span>Redact</span></label>
        <label><input type="radio" name="mode" value="replace"><span>Revise</span></label>
      </fieldset>
      <fieldset class="seg">
        <legend>Strictness</legend>
        <label><input type="radio" name="strictness" value="relaxed" checked><span>Default</span></label>
        <label><input type="radio" name="strictness" value="draconian"><span>DOJ Redaction</span></label>
        <label><input type="radio" name="strictness" value="hallucination"><span>SI Hallucination</span></label>
      </fieldset>
      <p class="hint" id="hint">${SITE.relaxedHint}</p>
      <fieldset class="seg">
        <legend>Watermark</legend>
        <label><input type="radio" name="watermark" value="no" checked><span>No</span></label>
        <label><input type="radio" name="watermark" value="yes"><span>Yes</span></label>
      </fieldset>
    </section>

    <section id="drop" class="drop" tabindex="0" role="button" aria-label="Choose a document">
      <input type="file" id="file" accept="${SUPPORTED.map((e) => '.' + e).join(',')}" hidden>
      <div class="drop-inner">
        <div class="drop-icon" aria-hidden="true">📄</div>
        <p><strong>Tap to choose a document</strong><span class="desktop-only"> or drop it here</span></p>
        <p class="small">PDF, Word, PowerPoint, Excel, OpenDocument, EPUB, HTML, Markdown, plain text</p>
      </div>
    </section>
    <p class="center"><button class="link" id="sample">No document handy? Try a sample: Executive Order ${EO_NUMBER} itself.</button></p>

    <section id="work" class="work" hidden aria-live="polite">
      <div class="meme-frame" id="meme"></div>
      <p class="caption" id="caption"></p>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="bar">
        <div class="fill" id="fill"></div>
        ${[1, 2, 3, 4].map((i) => `<span class="tick" style="left:${i * 20}%"></span>`).join('')}
      </div>
      <div id="result" class="result" hidden>
        <p id="summary"></p>
        <p id="warning" class="warning" hidden></p>
        <a id="download" class="btn" download>Download</a>
        <button id="again" class="link">Process another document</button>
      </div>
      <p id="error" class="error" hidden></p>
    </section>
  </main>

  <footer>
    <p><a class="btn" href="${SITE.siblingUrl}">${SITE.siblingLabel}</a></p>
    <p class="small">Satire. Not affiliated with, endorsed by, or compliant with any government agency.
      Your file never leaves your device: all processing happens in your browser.
      Redaction is cosmetic satire, not a records-management tool.</p>
    <p class="small">No civil servants were harmed during the making of this tool.</p>
    <p class="small">Inspired by Executive Order ${EO_NUMBER}.</p>
  </footer>
`;

// ---- options -------------------------------------------------------------
const opts = () => ({
  direction: SITE.direction,
  mode: document.querySelector('input[name=mode]:checked').value,
  strictness: document.querySelector('input[name=strictness]:checked').value,
  watermark: document.querySelector('input[name=watermark]:checked').value === 'yes',
});
document.querySelectorAll('input[name=strictness]').forEach((el) =>
  el.addEventListener('change', () => {
    $('#hint').textContent = HINTS[opts().strictness](SITE);
  }));

// ---- file picking --------------------------------------------------------
const drop = $('#drop');
const input = $('#file');
drop.addEventListener('click', () => input.click());
drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
input.addEventListener('change', () => input.files[0] && run(input.files[0]));
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', (e) => e.dataTransfer.files[0] && run(e.dataTransfer.files[0]));
$('#sample').addEventListener('click', async () => {
  try {
    const res = await fetch(sampleUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    run(new File([await res.blob()], `Executive-Order-${EO_NUMBER}.pdf`, { type: 'application/pdf' }));
  } catch (err) {
    console.error(err);
    $('#work').hidden = false;
    $('#error').textContent = 'Could not load the sample Executive Order. Try uploading your own document instead.';
    $('#error').hidden = false;
  }
});
$('#again').addEventListener('click', reset);

// ---- meme progress -------------------------------------------------------
function setStage(svgRoot, stage) {
  svgRoot.dataset.stage = stage;
  svgRoot.querySelectorAll('[data-from],[data-until]').forEach((el) => {
    const from = el.dataset.from != null ? +el.dataset.from : -1;
    const until = el.dataset.until != null ? +el.dataset.until : Infinity;
    el.classList.toggle('off', !(stage >= from && stage < until));
  });
}

let currentUrl = null;

function reset() {
  $('#work').hidden = true;
  $('#drop').hidden = false;
  $('#sample').parentElement.hidden = false;
  $('.controls').hidden = false;
  input.value = '';
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = null;
}

async function run(file) {
  const o = opts();
  const stages = SITE.meme.stages(o);
  $('#drop').hidden = true;
  $('#sample').parentElement.hidden = true;
  $('.controls').hidden = true;
  $('#work').hidden = false;
  $('#result').hidden = true;
  $('#error').hidden = true;
  $('#meme').innerHTML = SITE.meme.svg();
  const svg = $('#meme svg');
  setStage(svg, 0);
  $('#work').scrollIntoView({ behavior: 'smooth', block: 'start' });

  let real = 0;
  let finished = false;
  const t0 = performance.now();
  let lastStage = -1;
  let failed = false;

  const tick = () => {
    if (failed) return;
    const timeFrac = Math.min(1, (performance.now() - t0) / MIN_SHOW_MS);
    // Displayed progress can't outrun the real work, and can't outrun the clock.
    const shown = Math.min(timeFrac, finished ? 1 : Math.min(real, 0.95));
    const stage = Math.min(stages.length - 1, Math.floor(shown * stages.length));
    $('#fill').style.width = `${(shown * 100).toFixed(1)}%`;
    $('#bar').setAttribute('aria-valuenow', Math.round(shown * 100));
    if (stage !== lastStage) {
      setStage(svg, stage);
      $('#caption').textContent = stages[stage];
      lastStage = stage;
    }
    if (shown < 1) requestAnimationFrame(tick);
    else showResult();
  };

  let result;
  const showResult = () => {
    setStage(svg, stages.length - 1);
    $('#caption').textContent = stages[stages.length - 1];
    $('#summary').textContent = SITE.done(result.count);
    if (result.warning) { $('#warning').textContent = result.warning; $('#warning').hidden = false; } else $('#warning').hidden = true;
    currentUrl = URL.createObjectURL(result.blob);
    const a = $('#download');
    a.href = currentUrl;
    a.download = result.filename;
    a.textContent = `Download ${result.filename}`;
    $('#result').hidden = false;
  };

  requestAnimationFrame(tick);

  try {
    result = await processFile(file, o, (p) => { real = p; });
    finished = true;
  } catch (err) {
    console.error(err);
    failed = true;
    $('#fill').classList.add('failed');
    // Stop the animation where it is and show the error.
    $('#error').textContent = err.message || String(err);
    $('#error').hidden = false;
    const again = document.createElement('button');
    again.className = 'link';
    again.textContent = 'Try another document';
    again.onclick = () => { again.remove(); reset(); };
    $('#error').after(again);
  }
}
