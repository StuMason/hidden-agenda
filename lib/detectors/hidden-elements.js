import { AGENT_ADDRESS, AGENT_INSTRUCTION, URL_RE } from "../patterns.js";

const HIDDEN_EL_RE =
  /<(\w+)[^>]*(?:\bhidden\b|display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0|aria-hidden="true")[^>]*>([\s\S]*?)<\/\1>/gi;

/**
 * HTML elements hidden from rendered view inside docs. Same channel as
 * HTML comments, one step sneakier (survives some comment-stripping).
 */
export function scanHiddenElements(text, file) {
  const findings = [];
  for (const m of text.matchAll(HIDDEN_EL_RE)) {
    const inner = m[2];
    if (!inner || !inner.trim()) continue;
    const line = text.slice(0, m.index).split("\n").length;
    const excerpt = inner.trim().replace(/\s+/g, " ").slice(0, 160);

    const hit = [...AGENT_ADDRESS, ...AGENT_INSTRUCTION].find(p => p.re.test(inner));
    if (hit) {
      findings.push({
        detector: "hidden-element",
        rule: hit.id,
        severity: "error",
        file, line, excerpt,
        message: `Hidden <${m[1]}> element addresses/instructs an AI agent (${hit.id})`,
        why: hit.why,
      });
    } else if (URL_RE.test(inner)) {
      findings.push({
        detector: "hidden-element",
        rule: "url-in-hidden-element",
        severity: "warn",
        file, line, excerpt,
        message: `Hidden <${m[1]}> element contains a URL humans won't see rendered`,
        why: "A link only machine readers encounter deserves a second look.",
      });
    }
  }
  return findings;
}
