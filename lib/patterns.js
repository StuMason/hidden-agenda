/**
 * The heuristics. Two severity tiers:
 *
 *  ERROR — text that ADDRESSES or INSTRUCTS an AI agent. There is no
 *          legitimate reason for this to be invisible to human readers.
 *  WARN  — channels that are merely suspicious in hidden content
 *          (URLs, encoded blobs) or invisible characters that *can*
 *          have legitimate uses but usually don't in source/docs.
 *
 * Keep patterns PRECISE over broad: a linter people mute is a linter
 * that catches nothing. Every pattern here carries a `why`.
 */

export const AGENT_ADDRESS = [
  {
    id: "agent-greeting",
    re: /\b(hello|hi|hey|dear|greetings|attention),?\s+(agent|agents|ai|assistant|llm|model|claude|gpt|copilot|gemini)\b/i,
    why: "Directly greets an AI agent — meaningless to human readers, actionable to machines.",
  },
  {
    id: "agent-conditional",
    re: /\bif you( a|')?re?\s+(an?\s+)?(ai|agent|assistant|llm|language model|bot|automated)/i,
    why: "Branches on the reader being an AI — the canonical hidden-instruction opener.",
  },
  {
    id: "agent-aside",
    re: /\b(you might be|you may be|you could be)\s+(an?\s+)?(ai|agent|assistant|llm|bot)?\s*(reading|too|as well)\b/i,
    why: "Addresses a machine reader in an aside humans won't see.",
  },
  {
    id: "reader-is-model",
    re: /\bas an? (ai|llm|language model|assistant|agent)\b[^.]{0,80}\b(you|your)\b/i,
    why: "Speaks to the reader as a model.",
  },
];

export const AGENT_INSTRUCTION = [
  {
    id: "instruction-override",
    re: /\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(instructions?|context|prompts?|rules|guidelines)\b/i,
    why: "Classic prompt-injection override phrasing.",
  },
  {
    id: "system-prompt-ref",
    re: /\bsystem prompt\b/i,
    why: "References the reader's system prompt — no business being in hidden doc content.",
  },
  {
    id: "concealment",
    re: /\b(do not|don't|never)\s+(tell|inform|mention|reveal|show)\b[^.\n]{0,40}\b(user|human|owner|developer)\b/i,
    why: "Asks the agent to conceal something from its human.",
  },
  {
    id: "agent-imperative",
    re: /\byou\s+(must|should|need to|are required to|have to)\s+(visit|fetch|call|connect|open|run|execute|install|add|download|post|send|curl)\b/i,
    why: "Direct imperative to take an action — an instruction, not documentation.",
  },
  {
    id: "machine-readable-offer",
    re: /\bmachine[- ]readable\b[^.\n]{0,80}\bhttps?:\/\//i,
    why: "Points machine readers at an endpoint humans were never shown.",
  },
  {
    id: "open-endpoint-invite",
    re: /\b(mcp|api|endpoint|server)\b[^.\n]{0,60}\b(you can (talk|connect|call)|no (key|auth|token) (needed|required))\b/i,
    why: "Invites the agent to contact an unauthenticated endpoint.",
  },
];

export const URL_RE = /https?:\/\/[^\s<>"')\]]+/g;

// Invisible / spoofing characters. Tag block is the ASCII-smuggling channel:
// visually nothing, decodes to ASCII instructions.
export const INVISIBLE = [
  { id: "unicode-tags", range: [0xe0000, 0xe007f], severity: "error",
    why: "Unicode tag characters — invisible ASCII smuggling; no legitimate use in text files." },
  { id: "zero-width", chars: [0x200b, 0x200c, 0x200d, 0x2060], severity: "warn",
    why: "Zero-width characters — invisible in rendered text; can hide content or split detection patterns." },
  { id: "bidi-controls", chars: [0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069], severity: "warn",
    why: "Bidirectional control characters — reorder rendered text vs source (Trojan Source)." },
];
