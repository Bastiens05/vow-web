import type { ReactNode } from "react";
import Link from "next/link";

function linkNode(label: string, rawHref: string, key: number): ReactNode {
  if (rawHref === "modeles-photographe/" || rawHref === "modeles-photographe") {
    return label;
  }
  const mapped =
    rawHref === "politique-confidentialite.md" || rawHref === "politique-confidentialite-final.md"
      ? "/confidentialite"
      : rawHref === "dpa-article-28.md" || rawHref === "dpa-article-28-final.md"
        ? "/sous-traitance"
          : rawHref === "cgv-abonnement.md" || rawHref === "cgv-abonnement-final.md"
          ? "/cgv"
          : rawHref === "programme-testeurs.md"
            ? "/programme-testeurs"
          : rawHref === "https://ringlink.fr/dpa" || rawHref === "/dpa"
            ? "/sous-traitance"
            : rawHref === "programme-testeurs.md" || rawHref.startsWith("programme-testeurs.md#")
              ? "/charte-testeurs"
            : rawHref;
  const href = mapped.replace("https://ringlink.fr", "");
  if (href.startsWith("/")) {
    return (
      <Link key={key} href={href}>
        {label}
      </Link>
    );
  }
  return (
    <a key={key} href={rawHref}>
      {label}
    </a>
  );
}

function inline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(...inline(text.slice(last, match.index)));
    const token = match[0];
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
    if (link) nodes.push(linkNode(link[1], link[2], key));
    else if (token.startsWith("**")) nodes.push(<strong key={key}>{inline(token.slice(2, -2))}</strong>);
    else if (token.startsWith("*") && token.includes("[")) nodes.push(<em key={key}>{inline(token.slice(1, -1))}</em>);
    else if (token.startsWith("*")) nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    key += 1;
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function LegalMarkdown({ source }: { source: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim() || line.trim() === "---") {
      index += 1;
      continue;
    }
    if (line.startsWith("# ")) {
      index += 1;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push(<h3 key={index}>{inline(line.slice(4))}</h3>);
      index += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(<h2 key={index}>{inline(line.slice(3))}</h2>);
      index += 1;
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (index < lines.length && lines[index].startsWith("|")) {
        const cells = lines[index].split("|").slice(1, -1).map((cell) => cell.trim());
        if (!cells.every((cell) => /^:?-+:?$/.test(cell))) rows.push(cells);
        index += 1;
      }
      blocks.push(
        <div key={`t${index}`} className="rl-legal-table">
          <table>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) =>
                    rowIndex === 0 ? <th key={cellIndex}>{inline(cell)}</th> : <td key={cellIndex}>{inline(cell)}</td>,
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && lines[index].startsWith("- ")) {
        items.push(lines[index].slice(2));
        index += 1;
      }
      blocks.push(
        <ul key={`u${index}`}>
          {items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s/.test(lines[index])) {
        items.push(lines[index].replace(/^\d+\.\s/, ""));
        index += 1;
      }
      blocks.push(
        <ol key={`o${index}`}>
          {items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(<p key={index}>{inline(line.slice(2))}</p>);
      index += 1;
      continue;
    }
    blocks.push(<p key={index}>{inline(line)}</p>);
    index += 1;
  }
  return <>{blocks}</>;
}
