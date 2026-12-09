// Original SVG: a dignified civil servant who, step by step, becomes a clown.
// Every layer is drawn once; `data-from` / `data-until` decide which stage shows it,
// so CSS transitions animate each step.

export const clownStages = (opts) => [
  'Reading your document like a normal professional',
  'Locating every “AI”',
  'Replacing it with “SI”',
  opts.strictness === 'hallucination' ? 'Hallucinating a few extra words for good measure' : opts.strictness === 'draconian' ? 'Also fixing “Hawaii” (now “Hawsii”)' : 'Updating the agency letterhead',
  'Welcome to the Era of Super Intelligence',
];

export function clownSvg() {
  const curls = [];
  const colors = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#9b5de5'];
  // Rainbow wig puffs on both sides
  for (let i = 0; i < 7; i++) {
    const y = 70 + i * 13;
    const dx = 8 * Math.sin(i * 1.3);
    curls.push(`<circle cx="${32 + dx}" cy="${y}" r="15" fill="${colors[i % 6]}"/>`);
    curls.push(`<circle cx="${168 - dx}" cy="${y}" r="15" fill="${colors[(i + 3) % 6]}"/>`);
  }
  return `
<svg viewBox="0 0 200 240" class="meme clown" role="img" aria-label="A person gradually turning into a clown">
  <!-- suit & tie / ruffle collar -->
  <path d="M30,240 C35,200 60,190 100,190 C140,190 165,200 170,240 Z" fill="#2b3a55"/>
  <path d="M88,190 L100,205 L112,190 Z" fill="#fff" data-until="4"/>
  <path d="M96,200 L104,200 L108,236 L100,240 L92,236 Z" fill="#a4161a" data-until="4"/>
  <g data-from="4">
    ${[...Array(9)].map((_, i) => `<circle cx="${52 + i * 12}" cy="${196 + (i % 2) * 4}" r="10" fill="${i % 2 ? '#fff' : '#e9c46a'}" stroke="#333" stroke-width="1"/>`).join('')}
    <circle cx="100" cy="222" r="5" fill="#e63946"/><circle cx="100" cy="234" r="5" fill="#2a9d8f"/>
  </g>
  <!-- neat haircut (until wig) -->
  <path d="M42,95 C40,45 160,45 158,95 C150,70 50,70 42,95 Z" fill="#4a3426" data-until="4"/>
  <!-- wig -->
  <g data-from="4">${curls.join('')}</g>
  <!-- ears -->
  <ellipse cx="40" cy="118" rx="9" ry="14" fill="#e0ac69"/>
  <ellipse cx="160" cy="118" rx="9" ry="14" fill="#e0ac69"/>
  <!-- face: skin, then white paint fades in -->
  <ellipse cx="100" cy="118" rx="58" ry="70" fill="#f1c27d"/>
  <ellipse cx="100" cy="118" rx="58" ry="70" fill="#fdfdfd" data-from="1"/>
  <!-- cheeks -->
  <circle cx="66" cy="138" r="11" fill="#ff8fab" opacity=".8" data-from="3"/>
  <circle cx="134" cy="138" r="11" fill="#ff8fab" opacity=".8" data-from="3"/>
  <!-- eye diamonds + arched brows -->
  <g data-from="3">
    <path d="M76,88 L86,104 L76,120 L66,104 Z" fill="#457b9d"/>
    <path d="M124,88 L134,104 L124,120 L114,104 Z" fill="#457b9d"/>
    <path d="M62,84 Q76,66 90,84" stroke="#222" stroke-width="3" fill="none"/>
    <path d="M110,84 Q124,66 138,84" stroke="#222" stroke-width="3" fill="none"/>
  </g>
  <!-- sensible brows -->
  <g data-until="3">
    <path d="M64,92 L88,90" stroke="#4a3426" stroke-width="4" stroke-linecap="round"/>
    <path d="M112,90 L136,92" stroke="#4a3426" stroke-width="4" stroke-linecap="round"/>
  </g>
  <!-- eyes -->
  <circle cx="76" cy="104" r="5" fill="#222"/><circle cx="124" cy="104" r="5" fill="#222"/>
  <!-- glasses for the professional -->
  <g data-until="2" fill="none" stroke="#333" stroke-width="2.5">
    <rect x="62" y="94" width="28" height="20" rx="5"/><rect x="110" y="94" width="28" height="20" rx="5"/>
    <path d="M90,103 L110,103"/>
  </g>
  <!-- nose -->
  <path d="M100,112 Q96,130 104,130" stroke="#b07d4f" stroke-width="2.5" fill="none" data-until="2"/>
  <circle cx="100" cy="126" r="13" fill="#e01e37" data-from="2"/>
  <circle cx="95" cy="121" r="3.5" fill="#fff" opacity=".7" data-from="2"/>
  <!-- mouth: neutral, then big painted grin -->
  <path d="M84,156 L116,156" stroke="#7a4b2a" stroke-width="3" stroke-linecap="round" data-until="2"/>
  <path d="M64,148 Q100,190 136,148 Q100,168 64,148 Z" fill="#e01e37" data-from="2"/>
  <path d="M72,153 Q100,178 128,153" stroke="#fff" stroke-width="3" fill="none" data-from="2"/>
  <!-- tiny hat -->
  <g data-from="4">
    <path d="M78,58 L100,2 L122,58 Z" fill="#9b5de5" stroke="#333" stroke-width="1.5"/>
    <circle cx="100" cy="4" r="7" fill="#e9c46a"/>
    <circle cx="92" cy="40" r="3" fill="#fff"/><circle cx="106" cy="26" r="3" fill="#fff"/><circle cx="108" cy="48" r="3" fill="#fff"/>
  </g>
</svg>`;
}
