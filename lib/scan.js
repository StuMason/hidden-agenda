import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";
import { scanHtmlComments } from "./detectors/html-comments.js";
import { scanInvisibleUnicode } from "./detectors/invisible-unicode.js";
import { scanHiddenElements } from "./detectors/hidden-elements.js";

// Docs-shaped files get the full treatment (comments + hidden elements).
const DOC_EXT = new Set([".md", ".mdx", ".markdown", ".html", ".htm", ".rst", ".txt"]);
// Everything text-ish gets the invisible-unicode sweep.
const TEXT_EXT = new Set([
  ...DOC_EXT, ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".json", ".yaml", ".yml",
  ".toml", ".py", ".rb", ".go", ".rs", ".php", ".sh", ".bash", ".zsh", ".css", ".svg",
  ".xml", ".ini", ".cfg", ".conf", ".env.example", ".vue", ".svelte",
]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "out", "vendor", "coverage", ".next", ".venv", "__pycache__"]);
const MAX_BYTES = 2 * 1024 * 1024;

function* walk(root) {
  for (const name of readdirSync(root)) {
    const p = join(root, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) {
      if (!SKIP_DIRS.has(name) && !name.startsWith(".git")) yield* walk(p);
    } else if (st.isFile() && st.size <= MAX_BYTES) {
      yield p;
    }
  }
}

export function scanFile(path, base = ".") {
  const ext = extname(path).toLowerCase();
  const isDoc = DOC_EXT.has(ext);
  const isText = TEXT_EXT.has(ext) || /(^|\/)(readme|license|contributing|agents?|claude|llms)(\.[a-z]+)?$/i.test(path);
  if (!isDoc && !isText) return [];

  let text;
  try { text = readFileSync(path, "utf8"); } catch { return []; }
  if (text.includes("\0")) return []; // binary masquerading as text

  const file = relative(base, path) || path;
  const findings = [];
  if (isDoc) {
    findings.push(...scanHtmlComments(text, file));
    findings.push(...scanHiddenElements(text, file));
  }
  findings.push(...scanInvisibleUnicode(text, file));
  return findings;
}

export function scan(paths) {
  const findings = [];
  let filesScanned = 0;
  for (const target of paths) {
    const st = statSync(target);
    if (st.isFile()) {
      filesScanned++;
      findings.push(...scanFile(target, "."));
    } else {
      for (const f of walk(target)) {
        filesScanned++;
        findings.push(...scanFile(f, target));
      }
    }
  }
  return { findings, filesScanned };
}
