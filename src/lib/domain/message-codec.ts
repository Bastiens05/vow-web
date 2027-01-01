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

/** Texte montrable dans une notification : sans marqueur d'équipe ni chemin de stockage. */
export function publicNoticeBody(body: string): string {
  const decoded = decodeMessageBody(body);
  const cleaned = decoded.text
    .replace(/\u2063[\s\S]*?\u2063/g, " ")
    .replace(/\u2063/g, "")
    .replace(/\bequipe\b/gi, " ")
    .replace(/(?:^|\s)(?:[\w.-]+\/)+[\w./-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned) return cleaned;
  if (decoded.file?.name) return decoded.file.name;
  return "Nouveau message";
}
