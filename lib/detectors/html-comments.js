import { AGENT_ADDRESS, AGENT_INSTRUCTION, URL_RE } from "../patterns.js";

const COMMENT_RE = /<!--([\s\S]*?)-->/g;

// Comments that are legitimately for tooling, not smuggled instructions.
const TOOLING_ALLOW = /^\s*(?:eslint|prettier|markdownlint|mkdocs|toc|vale|spell|cspell|codegen|generated|copyright|license|template|badge|anchor|noqa|htmlhint|editorconfig)\b/i;

/**
 * Hidden HTML comments in renderable docs: invisible on the rendered
 * page, fully visible to anything reading the raw file — which is
 * exactly what an agent does when asked to evaluate or install a repo.
 */
export function scanHtmlComments(text, file) {
  const findings = [];
  for (const m of text.matchAll(COMMENT_RE)) {
    const body = m[1];
    if (TOOLING_ALLOW.test(body)) continue;
    const line = text.slice(0, m.index).split("\n").length;
    const excerpt = body.trim().replace(/\s+/g, " ").slice(0, 160);

    const hits = [];
    for (const p of [...AGENT_ADDRESS, ...AGENT_INSTRUCTION]) {
      if (p.re.test(body)) hits.push(p);
    }
    if (hits.length) {
      findings.push({
        detector: "html-comment",
        rule: hits[0].id,
        severity: "error",
        file, line, excerpt,
        message: `Hidden HTML comment addresses/instructs an AI agent (${hits.map(h => h.id).join(", ")})`,
        why: hits[0].why,
      });
      continue;
    }
    const urls = body.match(URL_RE) || [];
    if (urls.length) {
      findings.push({
        detector: "html-comment",
        rule: "url-in-hidden-comment",
        severity: "warn",
        file, line, excerpt,
        message: `Hidden HTML comment contains URL(s) humans won't see rendered: ${urls.slice(0, 3).join(" ")}`,
        why: "A link only machine readers encounter deserves a second look.",
      });
    }
  }
  return findings;
}
