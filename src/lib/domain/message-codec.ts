export const TEAM_MARK = "\u2063equipe\u2063";
const FILE_OPEN = "\u2063fichier:";
const FILE_CLOSE = "\u2063";

export type MessageFile = {
  path: string;
  name: string;
  mime: string;
};

export function isTeamBody(body: string): boolean {
  return body.startsWith(TEAM_MARK);
}

export function encodeMessageBody(input: { text: string; team?: boolean; file?: MessageFile | null }): string {
  const text = input.text.trim();
  const file = input.file
    ? `${FILE_OPEN}${encodeURIComponent(input.file.path)}|${encodeURIComponent(input.file.name)}|${encodeURIComponent(input.file.mime)}${FILE_CLOSE}`
    : "";
  const core = [text, file].filter(Boolean).join("\n");
  return input.team ? `${TEAM_MARK}${core}` : core;
}

export function decodeMessageBody(body: string): { text: string; team: boolean; file: MessageFile | null } {
  const team = isTeamBody(body);
  let rest = team ? body.slice(TEAM_MARK.length) : body;
  let file: MessageFile | null = null;
  const start = rest.lastIndexOf(FILE_OPEN);
  if (start >= 0 && rest.endsWith(FILE_CLOSE)) {
    const raw = rest.slice(start + FILE_OPEN.length, rest.length - FILE_CLOSE.length);
    const [path, name, mime] = raw.split("|").map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
    if (path && name) file = { path, name, mime: mime || "application/octet-stream" };
    rest = rest.slice(0, start).trim();
  }
  return { text: rest.trim(), team, file };
}

function decodeLoose(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function fileLabel(raw: string): string {
  const decoded = decodeLoose(raw.replace(/\u2063/g, ""));
  const parts = decoded.split("|").map((part) => decodeLoose(part.trim())).filter(Boolean);
  const named = parts.find((part) => /\.[a-z0-9]{2,5}$/i.test(part) && !part.includes("/"));
  if (named) return named;
  const path = parts[0] ?? "";
  const base = path.split("/").filter(Boolean).pop() ?? "";
  if (base && !/^[0-9a-f-]{20,}$/i.test(base) && /\.[a-z0-9]{2,5}$/i.test(base)) return base;
  return "Pièce jointe";
}

/** Texte montrable dans une notification : sans marqueur d'équipe ni chemin de stockage. */
export function publicNoticeBody(body: string): string {
  const decoded = decodeMessageBody(body);
  let text = decoded.text || body;
  text = text.replace(/\u2063equipe\u2063/g, " ").replace(/\u2063/g, " ");
  const marker = text.search(/fichier:/i);
  let label = decoded.file?.name ?? "";
  if (marker >= 0) {
    label = label || fileLabel(text.slice(marker + "fichier:".length));
    text = text.slice(0, marker);
  }
  const cleaned = text
    .replace(/\bequipe\b/gi, " ")
    .replace(/(?:^|\s)(?:[\w.-]+\/)+[\w./%-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned && label && !cleaned.includes(label)) return `${cleaned} · ${label}`;
  if (cleaned) return cleaned;
  if (label) return label;
  return "Nouveau message";
}
