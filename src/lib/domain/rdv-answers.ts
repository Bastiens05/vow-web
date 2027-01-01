export type RdvStoredAnswer = {
  fallback: string;
  note: string;
  answer: string;
};

const MARK = "\u2063rdv1:";

export function encodeRdvNote(answer: string, note: string): string {
  const payload = JSON.stringify({ answer: answer.slice(0, 400), note: note.slice(0, 1500) });
  return `${MARK}${payload}`.slice(0, 2000);
}

export function decodeRdvNote(raw: string): { answer: string; note: string } {
  if (!raw.startsWith(MARK)) return { answer: "", note: raw };
  try {
    const parsed = JSON.parse(raw.slice(MARK.length)) as { answer?: unknown; note?: unknown };
    return {
      answer: typeof parsed.answer === "string" ? parsed.answer : "",
      note: typeof parsed.note === "string" ? parsed.note : "",
    };
  } catch {
    return { answer: "", note: raw };
  }
}

export function joinFieldAnswers(values: readonly string[]): string {
  return values.map((value) => value.trim()).filter(Boolean).join(" · ");
}
