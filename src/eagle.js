// Large home-page eagle: same bird as the seal, but with Morpheus shades
// and two pills in its talons. Each pill is a link to one of the two sites.
export default `<svg class="eagle-svg" xmlns="http://www.w3.org/2000/svg" viewBox="8 36 224 172" role="group" aria-label="A bald eagle with one big eye, wearing sunglasses, holding a red SI pill and a blue AI pill">
  <defs>
    <clipPath id="shield"><path d="M101,93 H139 V122 Q139,146 120,155 Q101,146 101,122 Z"/></clipPath>
    <g id="wing">
      <path fill="#d9b04a" stroke="#8a6a1c" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"
        d="M106,98 C94,78 62,58 22,48 L22,50 C18.7,57.6 25.9,73.6 31,70 C27.7,77.6 34.9,93.6 40,90 C36.9,97.2 45.7,110.0 51,106 C48.1,112.9 58.5,123.3 64,119 C61.4,125.6 74.2,133.6 80,129 C77.4,135.0 90.2,138.2 96,133 C92.8,138.5 100.8,137.7 106,132 Z"/>
      <g fill="none" stroke="#8a6a1c" stroke-width="1" stroke-linecap="round">
        <path d="M100,100 C80,88 56,74 28,60"/><path d="M100,108 C78,100 56,88 36,80"/>
        <path d="M100,116 C80,112 62,102 46,96"/><path d="M100,124 C84,122 70,114 58,110"/>
      </g>
      <path fill="#f0cf72" d="M106,98 C94,78 62,58 22,48 C60,60 88,80 106,104 Z"/>
    </g>
  </defs>
  <!-- tail -->
  <path fill="#d9b04a" stroke="#8a6a1c" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" d="M105,148 L135,148 C139,160 143,172 139,182 C133,187 128,183 125,180 C122,190 118,190 115,180 C112,183 107,187 101,182 C97,172 101,160 105,148 Z"/>
  <path fill="none" stroke="#8a6a1c" stroke-width="1" d="M115,152 L112,176 M120,152 L120,182 M125,152 L128,176"/>

  <!-- wings -->
  <use href="#wing"/>
  <use href="#wing" transform="translate(240,0) scale(-1,1)"/>

  <!-- legs and talons: A on the left, S on the right -->
  <g fill="none" stroke="#d9b04a" stroke-linecap="round">
    <path d="M108,142 Q88,146 74,158" stroke-width="7"/>
    <path d="M132,142 Q152,146 166,158" stroke-width="7"/>
  </g>
  <a class="pill" href="si/" aria-label="Take the red SI pill: Avert your A-eyes (AI to SI)">
    <g transform="translate(62,172) rotate(-22)">
      <rect x="-30" y="-14" width="60" height="28" rx="14" fill="#d3202f" stroke="#6e0c15" stroke-width="1.6"/>
      <path d="M-22,-10 H18 Q24,-10 24,-6 H-22 Q-26,-6 -26,-8 Q-26,-10 -22,-10 Z" fill="#fff" opacity=".4"/>
      <text x="-9" y="5.5" text-anchor="middle" font-family="'Instrument Sans', Arial, sans-serif" font-weight="700" font-size="17" fill="#fff" stroke="#6e0c15" stroke-width=".5">SI</text>
    </g>
  </a>
  <a class="pill" href="ai/" aria-label="Take the blue AI pill: Open your S-eyes (SI to AI)">
    <g transform="translate(178,172) rotate(22)">
      <rect x="-30" y="-14" width="60" height="28" rx="14" fill="#2563d9" stroke="#0f2d73" stroke-width="1.6"/>
      <path d="M-22,-10 H18 Q24,-10 24,-6 H-22 Q-26,-6 -26,-8 Q-26,-10 -22,-10 Z" fill="#fff" opacity=".4"/>
      <text x="9" y="5.5" text-anchor="middle" font-family="'Instrument Sans', Arial, sans-serif" font-weight="700" font-size="17" fill="#fff" stroke="#0f2d73" stroke-width=".5">AI</text>
    </g>
  </a>
  <g fill="none" stroke="#d9b04a" stroke-width="3.4" stroke-linecap="round">
    <path d="M62,158 Q58,164 60,170"/><path d="M71,158 Q69,166 72,172"/><path d="M79,160 Q80,166 84,170"/>
    <path d="M178,158 Q182,164 180,170"/><path d="M169,158 Q171,166 168,172"/><path d="M161,160 Q160,166 156,170"/>
  </g>

  <!-- shield -->
  <g clip-path="url(#shield)">
    <rect x="101" y="93" width="38" height="70" fill="#fff6dc"/>
    <g fill="#c8102e">
      <rect x="106.4" y="93" width="5.4" height="70"/><rect x="117.2" y="93" width="5.4" height="70"/><rect x="128" y="93" width="5.4" height="70"/>
    </g>
    <rect x="101" y="93" width="38" height="13" fill="#2a4aa8"/>
    <g fill="#fff6dc"><circle cx="108" cy="99.5" r="1.3"/><circle cx="114" cy="99.5" r="1.3"/><circle cx="120" cy="99.5" r="1.3"/><circle cx="126" cy="99.5" r="1.3"/><circle cx="132" cy="99.5" r="1.3"/></g>
  </g>
  <path d="M101,93 H139 V122 Q139,146 120,155 Q101,146 101,122 Z" fill="none" stroke="#8a6a1c" stroke-width="1.6"/>

  <!-- one big eye in place of a head -->
  <path d="M112,82 L128,82 L131,96 L109,96 Z" fill="#d9b04a" stroke="#8a6a1c" stroke-width="1.2" stroke-linejoin="round"/>
  <g transform="translate(120,66) scale(1.55) translate(-120,-79)">
  <path d="M94,80 Q120,50 146,80 Q120,108 94,80 Z" fill="#fbf3dc" stroke="#8a6a1c" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="120" cy="79" r="13" fill="#2a4aa8" stroke="#141f4d" stroke-width="1.4"/>
  <circle cx="120" cy="79" r="8.5" fill="none" stroke="#5b7fe0" stroke-width="1.2" stroke-dasharray="2 2"/>
  <circle cx="120" cy="79" r="5.6" fill="#0b1030"/>
  <circle cx="115.5" cy="74.5" r="2.6" fill="#fff"/><circle cx="123.5" cy="82.5" r="1.2" fill="#fff"/>
  <path d="M94,80 Q120,50 146,80" fill="none" stroke="#8a6a1c" stroke-width="3.4" stroke-linecap="round"/>
  </g>
  <!-- Morpheus shades, one lens for one eye -->
  <g class="shades">
    <path d="M74,60 L30,52 M166,60 L210,52" stroke="#161616" stroke-width="3.6" stroke-linecap="round" fill="none"/>
    <path d="M72,52 Q72,48 78,48 H162 Q168,48 168,52 L165,77 Q164,86 155,86 H85 Q76,86 75,77 Z" fill="#07090f" fill-opacity=".86" stroke="#2c2c2c" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M80,51 H100 L88,84 H78 Z" fill="#fff" opacity=".16"/>
    <path d="M104,51 H110 L98,84 H92 Z" fill="#fff" opacity=".1"/>
    <g opacity=".7">
      <g transform="translate(112,69) rotate(-24)"><rect x="-10" y="-4.4" width="20" height="8.8" rx="4.4" fill="#d3202f"/></g>
      <g transform="translate(138,69) rotate(24)"><rect x="-10" y="-4.4" width="20" height="8.8" rx="4.4" fill="#2563d9"/></g>
    </g>
  </g>
</svg>`;
