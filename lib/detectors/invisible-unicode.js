import { INVISIBLE } from "../patterns.js";

/**
 * Characters that render as nothing (or reorder what renders).
 * Reported once per class per file with count + first location —
 * a file poisoned with 4,000 zero-widths should be one finding, not 4,000.
 */
export function scanInvisibleUnicode(text, file) {
  const found = new Map();
  let line = 1;
  for (let i = 0; i < text.length; i++) {
    const cp = text.codePointAt(i);
    if (cp === 10) { line++; continue; }
    if (cp > 0xffff) i++; // surrogate pair consumed
    for (const cls of INVISIBLE) {
      const hit = cls.range
        ? cp >= cls.range[0] && cp <= cls.range[1]
        : cls.chars.includes(cp);
      if (hit) {
        const e = found.get(cls.id) || { count: 0, firstLine: line, cls };
        e.count++;
        found.set(cls.id, e);
      }
    }
  }
  return [...found.values()].map(({ count, firstLine, cls }) => ({
    detector: "invisible-unicode",
    rule: cls.id,
    severity: cls.severity,
    file,
    line: firstLine,
    excerpt: `${count} occurrence(s), first at line ${firstLine}`,
    message: `Invisible unicode (${cls.id}) × ${count}`,
    why: cls.why,
  }));
}
