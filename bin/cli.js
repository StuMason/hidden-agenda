#!/usr/bin/env node
import { scan } from "../lib/scan.js";

const args = process.argv.slice(2);
const opts = { json: false, failOn: "error", quiet: false, paths: [] };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--json") opts.json = true;
  else if (a === "--quiet" || a === "-q") opts.quiet = true;
  else if (a === "--fail-on") opts.failOn = args[++i];
  else if (a === "--help" || a === "-h") { usage(); process.exit(0); }
  else if (a.startsWith("-")) { console.error(`unknown flag: ${a}`); usage(); process.exit(2); }
  else opts.paths.push(a);
}
if (!["error", "warn", "never"].includes(opts.failOn)) {
  console.error(`--fail-on must be error|warn|never`); process.exit(2);
}
if (!opts.paths.length) opts.paths.push(".");

function usage() {
  console.log(`hidden-agenda — find content in your repo that talks to AI agents behind your readers' backs

usage: hidden-agenda [paths...] [--json] [--quiet] [--fail-on error|warn|never]

detects:
  · hidden HTML comments that address or instruct AI agents
  · hidden HTML elements doing the same
  · URLs offered only to machine readers
  · invisible unicode (zero-width, bidi controls, tag-block smuggling)

exit codes: 0 clean · 1 findings at/above --fail-on threshold · 2 usage`);
}

let result;
try {
  result = scan(opts.paths);
} catch (e) {
  console.error(`hidden-agenda: ${e.message}`);
  process.exit(2);
}
const { findings, filesScanned } = result;
const errors = findings.filter(f => f.severity === "error");
const warns = findings.filter(f => f.severity === "warn");

if (opts.json) {
  console.log(JSON.stringify({ filesScanned, errors: errors.length, warns: warns.length, findings }, null, 2));
} else {
  for (const f of findings) {
    const tag = f.severity === "error" ? "\x1b[31mERROR\x1b[0m" : "\x1b[33mWARN \x1b[0m";
    console.log(`${tag} ${f.file}:${f.line}  [${f.detector}/${f.rule}]`);
    console.log(`      ${f.message}`);
    if (!opts.quiet) {
      console.log(`      » ${f.excerpt}`);
      console.log(`      why: ${f.why}`);
    }
  }
  const summary = `${filesScanned} file(s) scanned · ${errors.length} error(s) · ${warns.length} warning(s)`;
  console.log(findings.length ? `\n${summary}` : `✓ clean — ${summary}`);
}

const fail =
  (opts.failOn === "error" && errors.length) ||
  (opts.failOn === "warn" && (errors.length || warns.length));
process.exit(fail ? 1 : 0);
