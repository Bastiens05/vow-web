const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ParsedEmailFrom = {
  email: string;
  name: string | null;
  formatted: string;
};

/** Accepte `adresse@domaine` ou `Nom <adresse@domaine>`, y compris `RINGLINK <...>`. */
export function parseEmailFrom(raw: string | undefined | null): ParsedEmailFrom | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1).trim();
  }
  const angled = /^(?:"([^"]+)"|([^<>]*?))\s*<([^<>]+)>$/.exec(value);
  if (angled) {
    const name = (angled[1] ?? angled[2] ?? "").trim();
    const email = angled[3]?.trim() ?? "";
    if (!EMAIL.test(email)) return null;
    return {
      email,
      name: name || null,
      formatted: name ? `${name} <${email}>` : email,
    };
  }
  if (!EMAIL.test(value)) return null;
  return { email: value, name: null, formatted: value };
}
