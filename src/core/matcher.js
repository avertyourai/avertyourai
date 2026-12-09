// Pattern building and replacement logic shared by every file format.
//
// A "direction" is either "ai2si" (Avert your A-eyes) or "si2ai" (Open your S-eyes).
// Options: { mode: 'redact' | 'replace', strictness: 'relaxed' | 'draconian' | 'hallucination' }

export const REDACT_CHAR = '█'; // █

const SEP = '[\\s\\u00a0\\-]*'; // spaces, NBSP, hyphen, or nothing ("superintelligence")

const RULES = {
  ai2si: {
    phrases: [
      { re: `artificial${SEP}intelligence`, to: 'super intelligence' },
      { re: `artificially${SEP}intelligent`, to: 'super intelligent' },
    ],
    abbrev: { re: 'A\\.I\\.|\\bAI(?=s?\\b)', to: 'SI' },
    letters: { re: 'ai', to: 'si' },
  },
  si2ai: {
    phrases: [
      { re: `super${SEP}intelligence`, to: 'artificial intelligence' },
      { re: `super${SEP}intelligent`, to: 'artificially intelligent' },
    ],
    abbrev: { re: 'S\\.I\\.|\\bSI(?=s?\\b)', to: 'AI' },
    letters: { re: 'si', to: 'ai' },
  },
};

/**
 * Build a matcher for a direction + strictness.
 * Returns { regex, replacementFor(matchText) }.
 */
export const HALLUCINATION_RATE = 0.15;

export function buildMatcher(direction, strictness = 'relaxed', random = Math.random) {
  const rule = RULES[direction];
  if (!rule) throw new Error(`Unknown direction ${direction}`);
  if (strictness === 'hallucination') {
    // "SI Hallucination": ignore what the words are and pick some at random.
    return {
      regex: /[\p{L}\p{N}][\p{L}\p{N}'’]*/gu,
      accept: () => random() < HALLUCINATION_RATE,
      replacementFor: () => rule.abbrev.to,
    };
  }
  // Order matters: "intelligence" is listed before "intelligent" so it wins.
  const phrases = rule.phrases;
  const parts = phrases.map((p) => `(${p.re})`);
  parts.push(`(${rule.abbrev.re})`);
  if (strictness === 'draconian') parts.push(`(${rule.letters.re})`);
  // Relaxed: whole phrases case-insensitive, abbreviation case-sensitive-ish.
  // We use the 'i' flag for everything and filter abbreviations below.
  const regex = new RegExp(parts.join('|'), 'gi');

  const phraseRes = phrases.map((p) => new RegExp(`^(?:${p.re})$`, 'i'));
  const abbrevRe = new RegExp(`^(?:${rule.abbrev.re})$`, 'i');

  function classify(text) {
    for (let i = 0; i < phrases.length; i++) {
      if (phraseRes[i].test(text)) return { kind: 'phrase', to: phrases[i].to };
    }
    if (abbrevRe.test(text)) return { kind: 'abbrev', to: rule.abbrev.to };
    return { kind: 'letters', to: rule.letters.to };
  }

  return {
    regex,
    /** Should this match count? (relaxed mode ignores lowercase "ai"/"si" words like Spanish "si") */
    accept(text) {
      const c = classify(text);
      if (c.kind === 'abbrev' && strictness === 'relaxed') {
        // In relaxed mode only treat it as the acronym if it is upper-case.
        return text.replace(/\./g, '') === text.replace(/\./g, '').toUpperCase();
      }
      return true;
    },
    replacementFor(text) {
      const c = classify(text);
      if (c.kind === 'abbrev') {
        const dotted = text.includes('.');
        const base = matchCase(text.replace(/\./g, ''), c.to);
        return dotted ? base.split('').join('.') + '.' : base;
      }
      return matchCase(text, c.to);
    },
  };
}

/** Copy the case pattern of `source` onto `target`. */
export function matchCase(source, target) {
  const letters = source.replace(/[^A-Za-z]/g, '');
  if (!letters) return target;
  if (letters === letters.toUpperCase() && letters.length > 1) return target.toUpperCase();
  if (letters === letters.toLowerCase()) return target.toLowerCase();
  if (letters.length === target.replace(/[^A-Za-z]/g, '').length && letters.length <= 3) {
    // short tokens like "Ai" -> "Si", "aI" -> "sI": char-by-char
    let out = '';
    for (let i = 0, j = 0; i < target.length; i++) {
      const ch = target[i];
      if (/[A-Za-z]/.test(ch)) {
        const s = letters[j++];
        out += s === s.toUpperCase() ? ch.toUpperCase() : ch.toLowerCase();
      } else out += ch;
    }
    return out;
  }
  // Title-ish: capitalise each word if the source's words were capitalised
  const srcWords = source.split(/[\s \-]+/).filter(Boolean);
  const titled = srcWords.length > 1 && srcWords.every((w) => /^[A-Z]/.test(w));
  if (titled) return target.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  if (/^[A-Z]/.test(source)) return target[0].toUpperCase() + target.slice(1).toLowerCase();
  return target.toLowerCase();
}

/**
 * Find all matches in a string. Returns [{start, end, text, replacement}].
 */
export function findMatches(text, matcher) {
  const out = [];
  matcher.regex.lastIndex = 0;
  let m;
  while ((m = matcher.regex.exec(text)) !== null) {
    if (m[0].length === 0) { matcher.regex.lastIndex++; continue; }
    if (!matcher.accept(m[0])) continue;
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0], replacement: matcher.replacementFor(m[0]) });
  }
  return out;
}

/** What a match turns into, given the mode. */
export function outputFor(match, mode) {
  return mode === 'redact' ? REDACT_CHAR.repeat(Math.max(2, match.text.length)) : match.replacement;
}

/** Transform a plain string. Returns { text, count }. */
export function transformString(text, matcher, mode) {
  const matches = findMatches(text, matcher);
  if (!matches.length) return { text, count: 0 };
  let out = '';
  let pos = 0;
  for (const m of matches) {
    out += text.slice(pos, m.start) + outputFor(m, mode);
    pos = m.end;
  }
  return { text: out + text.slice(pos), count: matches.length };
}

/**
 * Transform text that is split across several pieces (e.g. Word runs) while
 * still catching matches that straddle piece boundaries. `pieces` is an array
 * of strings; returns { pieces: string[], count }.
 * Replacement text is placed in the piece where the match starts; the rest of
 * the match is removed from following pieces. Redaction keeps per-piece lengths.
 */
export function transformPieces(pieces, matcher, mode) {
  const joined = pieces.join('');
  const matches = findMatches(joined, matcher);
  if (!matches.length) return { pieces, count: 0 };
  // piece boundaries
  const bounds = [];
  let acc = 0;
  for (const p of pieces) { bounds.push([acc, acc + p.length]); acc += p.length; }
  const out = pieces.map(() => []);
  // Walk each piece, emitting segments.
  pieces.forEach((p, i) => {
    const [s, e] = bounds[i];
    let cursor = s;
    for (const m of matches) {
      if (m.end <= s || m.start >= e) continue;
      const segStart = Math.max(m.start, s);
      const segEnd = Math.min(m.end, e);
      out[i].push(joined.slice(cursor, segStart));
      if (mode === 'redact') {
        out[i].push(REDACT_CHAR.repeat(segEnd - segStart));
      } else if (segStart === m.start) {
        out[i].push(m.replacement);
      }
      cursor = segEnd;
    }
    out[i].push(joined.slice(cursor, e));
  });
  return { pieces: out.map((a) => a.join('')), count: matches.length };
}
