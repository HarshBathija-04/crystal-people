// Pure rules that decide what AI output is allowed on screen. Tested in verify.test.ts.

export const DIMENSIONS = ["quality", "attendance", "teamwork"] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export type Scores = Record<Dimension, number>;

export const LABEL: Record<Dimension, string> = {
  quality: "Output quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

// Index 0 is a score of 1. Shown under the score buttons and sent to the AI.
export const RUBRIC: Record<Dimension, string[]> = {
  quality: [
    "Repeated errors reach the customer or break the temperature record.",
    "Most work needs a second check.",
    "Work is right most of the time. Small slips are fixed in the shift.",
    "Work is right first time. Records are complete without reminders.",
    "Right first time, and finds a problem that others missed.",
  ],
  attendance: [
    "Often absent without notice. Shifts go uncovered.",
    "Late or absent often enough that others had to cover.",
    "Present for planned shifts. A few late starts, told in advance.",
    "On time for every shift. Leave is planned ahead.",
    "On time all month, and covered extra shifts when needed.",
  ],
  teamwork: [
    "Refuses to help, or conflict affects the shift.",
    "Works alone. Handovers miss details that others need.",
    "Helps when asked. Handovers are complete.",
    "Offers help or shares knowledge without being asked.",
    "Lifts the whole team, or solves a problem between teams.",
  ],
};

/** Split a comment into sentences. "1.5 degrees" and "6:30" stay whole. */
export const sentences = (text: string) =>
  text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 3);

/** Remove every known name before text leaves for the AI provider. */
export function redact(text: string, names: string[], as = "[name]") {
  const parts = names.flatMap((n) => [n, ...n.split(" ")]).sort((a, b) => b.length - a.length);
  return text.replace(new RegExp(`\\b(${parts.join("|")})\\b`, "gi"), as);
}

const flat = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

/** True only when the AI copied the quote from the source word for word. */
export const isQuoted = (quote: string, source: string) =>
  flat(quote).length >= 4 && flat(source).includes(flat(quote));

export type Finding = {
  status: "backed" | "missing" | "conflict";
  quote: string;
  precedent_id: number;
};
export type RawCheck = Record<Dimension, Finding> & {
  last_ask: string;
  last_ask_answered: boolean;
  question: string;
};

/** Drop any claim the AI cannot prove from the text it was given. */
export function verifyCheck(raw: RawCheck, draft: string, last: string, precedentIds: number[]): RawCheck {
  const out = { ...raw };
  for (const d of DIMENSIONS) {
    const f = { ...raw[d] };
    if (!precedentIds.includes(f.precedent_id)) f.precedent_id = 0;
    if (f.status === "missing") f.quote = "";
    else if (!isQuoted(f.quote, draft)) {
      out[d] = { status: "missing", quote: "", precedent_id: 0 };
      continue;
    }
    out[d] = f;
  }
  // A fragment such as "offered to help" is a past action, not a request.
  const request = /\bplease\b/i.test(raw.last_ask) || sentences(last).some((s) => flat(s).startsWith(flat(raw.last_ask)));
  if (!isQuoted(raw.last_ask, last) || !request) out.last_ask = "";
  return out;
}
