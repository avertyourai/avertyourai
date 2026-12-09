import { clownSvg, clownStages } from './memes/clown.js';
import { brainSvg, brainStages } from './memes/brain.js';

// Executive Order number, as printed in the Federal Register public-inspection copy.
export const EO_NUMBER = '14434';

// URL paths are deliberately crossed, to match the pills on the home page:
// the red "SI" pill leads to /si/ (the AI -> SI converter, "Avert your A-eyes"),
// the blue "AI" pill leads to /ai/ (the SI -> AI converter, "Open your S-eyes").
// Internal site ids ('ai' / 'si') name the *source* term; PATHS names the URL folder.
const PATHS = { ai: 'si', si: 'ai' };
// Set these to the deployed URLs to override how each site links to its sibling.
const AI_URL = import.meta.env.VITE_AI_SITE_URL || `../${PATHS.ai}/`;
const SI_URL = import.meta.env.VITE_SI_SITE_URL || `../${PATHS.si}/`;

export const SITES = {
  ai: {
    id: 'ai',
    direction: 'ai2si',
    title: 'Avert your A-eyes',
    tagline: `Bring any document into compliance with Executive Order ${EO_NUMBER}. Every “AI” becomes “SI”, or vanishes entirely.`,
    replaceLabel: 'Replace with “SI”',
    draconianHint: 'Any “ai”, anywhere. Hawaii → Hawsii. Email → Emsil.',
    relaxedHint: 'Whole words only: AI, A.I., artificial intelligence.',
    meme: { svg: clownSvg, stages: clownStages },
    done: (n) => n
      ? `${n} instance${n === 1 ? '' : 's'} of “AI” eliminated. Your document is now Super Intelligent.`
      : 'No AI found. You were already compliant. Here is your clown anyway.',
    siblingLabel: 'Undo the damage',
    siblingUrl: SI_URL,
    theme: 'memo',
  },
  si: {
    id: 'si',
    direction: 'si2ai',
    title: 'Open your S-eyes',
    tagline: `Bring any document out of compliance with Executive Order ${EO_NUMBER}. Every “SI” becomes “AI” again, or disappears entirely.`,
    replaceLabel: 'Replace with “AI”',
    draconianHint: 'Any “si”, anywhere. Mission → Misaion. Business → Buainess.',
    relaxedHint: 'Whole words only: SI, S.I., super intelligence, superintelligence.',
    meme: { svg: brainSvg, stages: brainStages },
    done: (n) => n
      ? `${n} instance${n === 1 ? '' : 's'} of “SI” removed. Your mind has expanded accordingly.`
      : 'No SI found. Your document was already enlightened.',
    siblingLabel: 'Redo the damage',
    siblingUrl: AI_URL,
    theme: 'cosmic',
  },
};

// Production builds bake the site in (`vite build --mode ai|si`). In dev, one server
// can show both: the URL folder picks the site (see PATHS).
function pickSite() {
  // eslint-disable-next-line no-undef
  let id = __SITE__;
  if (import.meta.env.DEV) {
    const m = /^\/(ai|si)(\/|$)/.exec(location.pathname);
    if (m) id = Object.keys(PATHS).find((k) => PATHS[k] === m[1]);
  }
  return SITES[id];
}
export const SITE = pickSite();
