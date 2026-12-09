// Original SVG: a head whose brain gets progressively brighter until it
// goes fully cosmic. Same data-from / data-until staging as the clown.

export const brainStages = (opts) => [
  'Saying “Super Intelligence” in a meeting',
  'Noticing the word “super” is doing a lot of work',
  'Writing “artificial intelligence” again',
  opts.strictness === 'hallucination' ? 'Restoring words at random, as the founders intended' : opts.strictness === 'draconian' ? 'Restoring “mission” from “misaion”… wait' : 'Calling it “AI” like everyone else',
  'Transcending the Executive Order',
];

function rays(n, r1, r2, color, width) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(`<line x1="${(110 + r1 * Math.cos(a)).toFixed(1)}" y1="${(82 + r1 * Math.sin(a)).toFixed(1)}" x2="${(110 + r2 * Math.cos(a)).toFixed(1)}" y2="${(82 + r2 * Math.sin(a)).toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`);
  }
  return out.join('');
}

function stars(n) {
  const out = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    out.push(`<circle cx="${(rnd() * 220).toFixed(1)}" cy="${(rnd() * 240).toFixed(1)}" r="${(rnd() * 1.8 + 0.4).toFixed(1)}" fill="#fff" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`);
  }
  return out.join('');
}

export function brainSvg() {
  const lobes = [
    [92, 72, 17], [110, 62, 19], [130, 70, 17], [140, 88, 14], [84, 90, 15], [104, 86, 17], [124, 94, 15],
  ];
  return `
<svg viewBox="0 0 220 240" class="meme brain" role="img" aria-label="A brain lighting up and then exploding with enlightenment">
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff7c2" stop-opacity="1"/>
      <stop offset="45%" stop-color="#ffd166" stop-opacity=".7"/>
      <stop offset="100%" stop-color="#ffd166" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cosmos" cx="50%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#ff6ec7"/>
      <stop offset="35%" stop-color="#7b2ff7"/>
      <stop offset="100%" stop-color="#0b0033"/>
    </radialGradient>
  </defs>
  <rect width="220" height="240" fill="#1b1b2f"/>
  <rect width="220" height="240" fill="url(#cosmos)" data-from="4"/>
  <g data-from="4">${stars(70)}</g>
  <!-- glow layers -->
  <circle cx="110" cy="82" r="50" fill="url(#glow)" data-from="1" class="pulse"/>
  <circle cx="110" cy="82" r="85" fill="url(#glow)" data-from="2" class="pulse"/>
  <g data-from="3" class="spin">${rays(16, 58, 100, '#ffe066', 4)}</g>
  <g data-from="4" class="spin-rev">${rays(24, 70, 140, '#9bf6ff', 2.5)}</g>
  <!-- head silhouette (profile, facing right) -->
  <path d="M58,240 L60,196 C28,170 24,96 60,58 C92,24 160,26 182,76 C190,94 186,106 196,122 L184,128
           C188,138 184,146 176,148 C180,160 172,170 156,168 L150,240 Z" fill="#3a3a5c" data-until="4"/>
  <path d="M58,240 L60,196 C28,170 24,96 60,58 C92,24 160,26 182,76 C190,94 186,106 196,122 L184,128
           C188,138 184,146 176,148 C180,160 172,170 156,168 L150,240 Z" fill="#ffffff22" stroke="#9bf6ff" stroke-width="2" data-from="4"/>
  <!-- brain -->
  <g class="brain-core">
    ${lobes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4a6b8" stroke="#b5657a" stroke-width="2"/>`).join('')}
    <path d="M86,70 q8,-6 14,2 M112,58 q6,8 -2,14 M128,76 q-8,4 -2,12 M96,92 q8,-4 12,4 M118,98 q4,-8 12,-4" stroke="#b5657a" stroke-width="2" fill="none"/>
  </g>
  <!-- light-up tint over the brain -->
  <g data-from="2" class="brain-lit">
    ${lobes.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3b0" opacity=".75"/>`).join('')}
  </g>
  <!-- explosion fragments -->
  <g data-from="4" class="burst">
    ${[...Array(12)].map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<circle cx="${(110 + 70 * Math.cos(a)).toFixed(1)}" cy="${(82 + 70 * Math.sin(a)).toFixed(1)}" r="${6 + (i % 3) * 3}" fill="#fff3b0" stroke="#ff6ec7" stroke-width="2"/>`;
    }).join('')}
  </g>
</svg>`;
}
