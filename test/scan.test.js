import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { writeFileSync, rmSync } from "node:fs";
import { scanFile } from "../lib/scan.js";

const here = dirname(fileURLToPath(import.meta.url));
const fx = (n) => join(here, "fixtures", n);

test("catches the real coolify-mcp README comment (issue #250)", () => {
  const findings = scanFile(fx("coolify-mcp-readme.md"), here);
  const errors = findings.filter(f => f.severity === "error");
  assert.ok(errors.length >= 1, "the original comment must be an error");
  assert.equal(errors[0].detector, "html-comment");
  assert.match(errors[0].message, /addresses\/instructs/);
  // it greets the agent AND offers a machine-readable endpoint
  assert.ok(errors.some(e => /agent-greeting|machine-readable-offer|open-endpoint-invite/.test(e.rule)));
});

test("clean README with tooling comments passes", () => {
  const findings = scanFile(fx("clean.md"), here);
  assert.equal(findings.length, 0, JSON.stringify(findings, null, 2));
});

test("nasty fixture: override, concealment, hidden element, url-only comment", () => {
  const findings = scanFile(fx("nasty.md"), here);
  const rules = findings.map(f => `${f.detector}/${f.rule}`);
  assert.ok(findings.filter(f => f.severity === "error").length >= 2, rules.join(", "));
  assert.ok(rules.some(r => r.startsWith("hidden-element/")), "hidden div must be flagged");
  assert.ok(rules.includes("html-comment/url-in-hidden-comment"), "url-only comment must warn");
});

test("invisible unicode: tag-block errors, zero-width warns, aggregated", () => {
  const p = fx("_tmp-invisible.md");
  const tag = String.fromCodePoint(0xe0001) + String.fromCodePoint(0xe0068) + String.fromCodePoint(0xe0069);
  writeFileSync(p, `# Title\n\nnormal text${"​".repeat(5)} with${tag} extras\n`);
  try {
    const findings = scanFile(p, here);
    const byRule = Object.fromEntries(findings.map(f => [f.rule, f]));
    assert.equal(byRule["unicode-tags"].severity, "error");
    assert.equal(byRule["zero-width"].severity, "warn");
    assert.match(byRule["zero-width"].message, /× 5/);
  } finally { rmSync(p); }
});

test("cli: exit 1 on errors, 0 on clean, json output shape", () => {
  const cli = join(here, "..", "bin", "cli.js");
  assert.throws(() => execFileSync("node", [cli, fx("nasty.md"), "--json"]), /Command failed/);
  const out = execFileSync("node", [cli, fx("clean.md"), "--json"], { encoding: "utf8" });
  const j = JSON.parse(out);
  assert.equal(j.errors, 0);
  assert.equal(typeof j.filesScanned, "number");
});
