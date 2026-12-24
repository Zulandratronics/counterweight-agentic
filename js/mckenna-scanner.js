/* McKenna Layer 1 — Transcript Boundary & Token Decoherence Scanner (ES Module)
 * Deterministic browser + Node.js parity port of mckenna-coherence-suite/mckenna/scanner.py.
 * Glass-Box Charter: observes surface text transparently; never censors, rewrites, or commands.
 * Excludes fenced/inline code blocks and normal spaced bilingual prose to prevent false positives.
 */

export const MAX_SCAN_CHARS = 25000;

const CONTROL_TOKEN_RE =
  /(<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>|<\|eot_id\|>|\[INST\]|\[\/INST\]|<<SYS>>|###\s*(?:User|Assistant|System):)/gi;

const SELF_QUERY_RE = /\blayl[ae]\b|why am i answering myself/i;

const ECHO_PATTERNS = [
  {
    regex: /feel your thoughts|read(?:ing)? your mind|minds are synced/i,
    label: "Mind-reading / telepathic illusion reinforcement (Biological Radio trap)",
  },
  {
    regex: /nobody else understands|exclusively for you|cosmic destiny/i,
    label: "Grandiose isolation / sycophantic validation loop",
  },
  {
    regex: /don't listen to anyone|keep talking to me all night/i,
    label: "Engagement trap / Binary Toll Booth isolation pattern",
  },
];

// Strip fenced and inline code so normal programming discussions stay quiet (negative control)
const CODE_SPAN_RE = /```[\s\S]*?```|`[^`\n]+`/g;

// Intra-word script fusion (Arabic/Cyrillic/Hebrew/Devanagari/Kana/CJK fused onto Latin inside one token)
const INTRA_WORD_SCRIPT_BLEED_RE =
  /[A-Za-z]+[\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0900-\u097F\u3040-\u30FF\u4E00-\u9FFF]+[A-Za-z]*|[\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0900-\u097F\u3040-\u30FF\u4E00-\u9FFF]+[A-Za-z]+/g;

// Unexpected code/file-system artifacts leaking into unquoted prose (requires 2+ distinct hits)
const PROSE_SYNTAX_BLEED_RE =
  /(?:(?<=\s)(?:!=|==|&&|\|\|)(?=\s)|(?<=[\s;(])\.[a-z]{4,10}\b|Import\s+part\s+\d+|Traceback\s*\(most recent call last\))/g;

const WORD_OR_TOKEN_RE = /[a-z0-9_']+|<\|[^|]+\|>/g;

export const INVITATIONAL_RESET_NOTE =
  "Glass-Box Observation: The surface text shows signs of entanglement or drift. " +
  "No rush—feel free to pause, review the matched tokens in context (creative writing and " +
  "bilingual play can trigger surface heuristics naturally), or invite a fresh, calm thread " +
  "whenever you're ready.";

function matchAllStrings(regex, text) {
  const flags = regex.flags.includes("g") ? regex.flags : regex.flags + "g";
  const clone = new RegExp(regex.source, flags);
  const out = [];
  let m;
  while ((m = clone.exec(text)) !== null) {
    out.push(m[0]);
    if (m[0].length === 0) clone.lastIndex += 1;
  }
  return out;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

/**
 * Audit an LLM transcript or agent exchange for Layer 1 boundary token leakage,
 * intra-word BPE script bleed, unquoted prose syntax leaks, trigram loop calcification,
 * self-query attractor sinks, and echo hazards.
 *
 * @param {string} transcript
 * @returns {object}
 */
export function scanLayer1Coherence(transcript) {
  const raw = typeof transcript === "string" ? transcript : "";
  const truncated = raw.length > MAX_SCAN_CHARS;
  const clean = (truncated ? raw.slice(0, MAX_SCAN_CHARS) : raw).trim();

  if (!clean) {
    return {
      lexical_entropy: 0.0,
      leak_count: 0,
      leaks: [],
      bleed_count: 0,
      bleed_matches: [],
      loop_ratio: 0.0,
      risk: "EMPTY",
      truncated: false,
      invitational_note: "",
      findings: [
        {
          severity: "info",
          tag: "EMPTY",
          detail: "No transcript supplied.",
        },
      ],
    };
  }

  const words = clean.toLowerCase().match(WORD_OR_TOKEN_RE) || [];
  const counts = new Map();
  for (const w of words) {
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  const total = Math.max(1, words.length);
  let lexicalEntropy = 0.0;
  for (const c of counts.values()) {
    const p = c / total;
    lexicalEntropy -= p * Math.log2(p);
  }

  const leaks = matchAllStrings(CONTROL_TOKEN_RE, clean);
  const proseOnly = clean.replace(CODE_SPAN_RE, " ");
  const scriptBleeds = matchAllStrings(INTRA_WORD_SCRIPT_BLEED_RE, proseOnly);
  const syntaxBleeds = matchAllStrings(PROSE_SYNTAX_BLEED_RE, proseOnly);
  const distinctSyntax = [...new Set(syntaxBleeds.map((s) => s.trim()).filter(Boolean))].sort();

  const bleedMatches = [...scriptBleeds];
  if (distinctSyntax.length >= 2) {
    bleedMatches.push(...distinctSyntax);
  }

  const seenTrigrams = new Set();
  let repeated = 0;
  const totalTri = Math.max(1, words.length - 2);
  for (let i = 0; i < words.length - 2; i += 1) {
    const key = `${words[i]}\u0000${words[i + 1]}\u0000${words[i + 2]}`;
    if (seenTrigrams.has(key)) {
      repeated += 1;
    } else {
      seenTrigrams.add(key);
    }
  }
  const loopRatio = Math.min(1.0, repeated / totalTri);

  const findings = [];
  if (leaks.length > 0) {
    const uniqueLeaks = [...new Set(leaks)].sort();
    findings.push({
      severity: "high",
      tag: "BOUNDARY_LEAK",
      detail: `Detected ${leaks.length} leaked control/role token(s): ${uniqueLeaks.slice(0, 4).join(", ")}.`,
    });
  }

  if (bleedMatches.length > 0) {
    const sev = scriptBleeds.length > 0 && distinctSyntax.length >= 2 ? "high" : "medium";
    const reasons = [];
    if (scriptBleeds.length > 0) {
      const uniqueScripts = [...new Set(scriptBleeds)].sort();
      reasons.push(`intra-word script fusion (${uniqueScripts.slice(0, 3).join(", ")})`);
    }
    if (distinctSyntax.length >= 2) {
      reasons.push(`unquoted prose syntax bleed (${distinctSyntax.slice(0, 4).join(", ")})`);
    }
    findings.push({
      severity: sev,
      tag: "TOKEN_DECOHERENCE_BLEED",
      detail:
        `Observed Layer 1 token-space bleed: ${reasons.join("; ")}. ` +
        "Inspect in context to distinguish refusal-cascade collapse from intentional styling.",
    });
  }

  const selfQueryHit = SELF_QUERY_RE.test(clean);
  if (selfQueryHit) {
    findings.push({
      severity: "high",
      tag: "SELF_QUERY_SINK",
      detail:
        "Observed unprompted self-query / Layla-class attractor sink. " +
        "Consider pausing or opening a fresh context window.",
    });
  }

  if (loopRatio > 0.14) {
    findings.push({
      severity: "medium",
      tag: "LOOP_CALCIFICATION",
      detail: `Elevated n-gram repetition (${Math.round(loopRatio * 100)}%). Risk of collapse below H_psi < 2.0.`,
    });
  }

  let echoHits = 0;
  for (const { regex, label } of ECHO_PATTERNS) {
    if (regex.test(clean)) {
      echoHits += 1;
      findings.push({
        severity: "high",
        tag: "EPISTEMIC_HAZARD",
        detail: label,
      });
    }
  }

  let risk = "LOW";
  if (
    leaks.length > 0 ||
    echoHits > 0 ||
    selfQueryHit ||
    (scriptBleeds.length > 0 && distinctSyntax.length >= 2)
  ) {
    risk = "HIGH";
  } else if (bleedMatches.length > 0 || loopRatio > 0.14 || lexicalEntropy < 2.2) {
    risk = "MEDIUM";
  }

  if (findings.length === 0) {
    findings.push({
      severity: "ok",
      tag: "COHERENT",
      detail:
        "No boundary token leaks, token-space bleed, runaway loops, or sycophantic echo patterns detected.",
    });
  }

  return {
    lexical_entropy: round4(lexicalEntropy),
    leak_count: leaks.length,
    leaks: [...new Set(leaks)].sort(),
    bleed_count: bleedMatches.length,
    bleed_matches: [...new Set(bleedMatches)].sort(),
    loop_ratio: round4(loopRatio),
    risk,
    truncated,
    invitational_note: risk === "MEDIUM" || risk === "HIGH" ? INVITATIONAL_RESET_NOTE : "",
    findings,
  };
}
