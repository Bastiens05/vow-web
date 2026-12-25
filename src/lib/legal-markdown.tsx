import Link from "next/link";
import type { ReactNode } from "react";

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`${key}-${index}`}>{token.slice(2, -2)}</strong>);
    } else {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const label = link?.[1] ?? token;
      const href = link?.[2] ?? "#";
      if (href.startsWith("/")) {
        nodes.push(
          <Link key={`${key}-${index}`} href={href} className="underline">
            {label}
          </Link>,
        );
      } else {
        nodes.push(
          <a key={`${key}-${index}`} href={href} className="underline">
            {label}
          </a>,
        );
      }
    }
    last = start + token.length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function table(rows: string[][], key: string): ReactNode {
  const [head, ...body] = rows;
  return (
    <div key={key} className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm leading-6">
        {head ? (
          <thead>
            <tr>
              {head.map((cell) => (
                <th key={cell} className="border-b border-line px-2 py-2 font-medium">
                  {inline(cell, `${key}-h`)}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {body.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, index) => (
                <td key={`${cell}-${index}`} className="border-b border-line px-2 py-2 align-top">
                  {inline(cell, `${key}-c${index}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function legalTitle(markdown: string): string {
  const heading = markdown.split("\n").find((line) => line.startsWith("# "));
  return heading?.slice(2).trim() || "Ringlink";
}

export function renderLegalMarkdown(markdown: string): ReactNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (line.startsWith("# ")) {
      i += 1;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={index} className="pt-3 text-lg font-medium">
          {inline(line.slice(4), `h3-${index}`)}
        </h3>,
      );
      index += 1;
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={index} className="pt-6 text-xl font-medium">
          {inline(line.slice(3), `h2-${index}`)}
        </h2>,
      );
      index += 1;
      i += 1;
      continue;
    }
    if (line.trim() === "---") {
      blocks.push(<hr key={index} className="border-line" />);
      index += 1;
      i += 1;
      continue;
    }
    if (line.startsWith("|")) {
      const raw: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
        raw.push(lines[i] ?? "");
        i += 1;
      }
      const rows = raw.filter((row) => !/^\|\s*-+/.test(row)).map(cells);
      blocks.push(table(rows, `t-${index}`));
      index += 1;
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith("- ")) {
        items.push((lines[i] ?? "").slice(2));
        i += 1;
      }
      blocks.push(
        <ul key={index} className="list-disc space-y-2 pl-5">
          {items.map((item) => (
            <li key={item}>{inline(item, `li-${index}`)}</li>
          ))}
        </ul>,
      );
      index += 1;
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && (lines[i] ?? "").trim() && !/^(#|---|\||- )/.test(lines[i] ?? "")) {
      paragraph.push((lines[i] ?? "").trim());
      i += 1;
    }
    blocks.push(
      <p key={index} className="leading-7">
        {inline(paragraph.join(" "), `p-${index}`)}
      </p>,
    );
    index += 1;
  }
  return blocks;
}
