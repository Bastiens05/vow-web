import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function channel(value: number) {
  const scaled = value / 255;
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

export function contrastRatio(foreground: string, background: string) {
  const first = luminance(foreground);
  const second = luminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

function token(css: string, name: string) {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) throw new Error(`Jeton absent : ${name}`);
  return match[1];
}

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

const pairs = [
  ["texte app sur ivoire", "--vow-ink", "--vow-bg", 4.5],
  ["texte app sur blanc", "--vow-ink", "--vow-paper", 4.5],
  ["sous-titre sur ivoire", "--vow-muted", "--vow-bg", 4.5],
  ["sous-titre sur blanc", "--vow-muted", "--vow-paper", 4.5],
  ["accent sur ivoire", "--vow-accent", "--vow-bg", 4.5],
  ["accent sur blanc", "--vow-accent", "--vow-paper", 4.5],
  ["icône blanche sur sauge", "--vow-sage-icon", "--vow-sage", 4.5],
  ["succès sur blanc", "--vow-ok", "--vow-paper", 4.5],
  ["succès sur ivoire", "--vow-ok", "--vow-bg", 4.5],
  ["erreur sur blanc", "--vow-danger", "--vow-paper", 4.5],
  ["erreur sur fond d'erreur", "--vow-danger", "--vow-danger-bg", 4.5],
  ["texte accueil sur fond sombre", "--land-ink", "--land-bg", 4.5],
  ["texte accueil sur centre forêt", "--land-ink", "--land-center", 4.5],
  ["sous-titre accueil sur centre forêt", "--land-muted", "--land-center", 4.5],
  ["texte accueil sur carte", "--land-ink", "--land-card", 4.5],
  ["sous-titre accueil sur fond sombre", "--land-muted", "--land-bg", 4.5],
  ["sous-titre accueil sur carte", "--land-muted", "--land-card", 4.5],
  ["accent accueil sur fond sombre", "--land-accent", "--land-bg", 4.5],
  ["accent accueil sur carte", "--land-accent", "--land-card", 4.5],
  ["erreur accueil sur carte", "--land-danger", "--land-card", 4.5],
] as const;

describe("contraste de la palette", () => {
  it("garde chaque paire de texte au-dessus du seuil", () => {
    const measured = pairs.map(([label, foreground, background, minimum]) => {
      const ratio = contrastRatio(token(css, foreground), token(css, background));
      return { label, ratio, minimum };
    });
    const weak = measured.filter((item) => item.ratio + 1e-6 < item.minimum);
    expect(weak, weak.map((item) => `${item.label} ${item.ratio.toFixed(2)}`).join(", ")).toEqual([]);
  });

  it("ne laisse plus la palette brune dans les feuilles de style", () => {
    const landing = readFileSync(new URL("../../components/marketing/landing-immersive.css", import.meta.url), "utf8");
    expect(`${css}\n${landing}`).not.toMatch(/#2a1f17|#140e0a|#c8a46a|#1a120d|#121110|#1c140f/i);
  });
});
