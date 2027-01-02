import { readFileSync } from "node:fs";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { wrapPdfText } from "@/lib/domain/pdf-wrap";

export const VAT_CIBS = "TVA non applicable, art. L.233-3 du CIBS";

export const WARRANTY_TITLE = "Garantie légale de conformité et vices cachés";

export const WARRANTY_PARAS = [
  "Le consommateur dispose d'un délai de deux ans à compter de la délivrance du bien pour obtenir la mise en œuvre de la garantie légale de conformité en cas d'apparition d'un défaut de conformité. Durant ce délai, le consommateur n'est tenu d'établir que l'existence du défaut de conformité et non la date d'apparition de celui-ci.",
  "Lorsque le contrat de vente du bien prévoit la fourniture d'un contenu numérique ou d'un service numérique de manière continue pendant une durée supérieure à deux ans, la garantie légale est applicable à ce contenu numérique ou ce service numérique tout au long de la période de fourniture prévue. Durant ce délai, le consommateur n'est tenu d'établir que l'existence du défaut de conformité affectant le contenu numérique ou le service numérique et non la date d'apparition de celui-ci.",
  "La garantie légale de conformité emporte obligation pour le professionnel, le cas échéant, de fournir toutes les mises à jour nécessaires au maintien de la conformité du bien.",
  "La garantie légale de conformité donne au consommateur droit à la réparation ou au remplacement du bien dans un délai de trente jours suivant sa demande, sans frais et sans inconvénient majeur pour lui.",
  "Si le bien est réparé dans le cadre de la garantie légale de conformité, le consommateur bénéficie d'une extension de six mois de la garantie initiale.",
  "Si le consommateur demande la réparation du bien, mais que le vendeur impose le remplacement, la garantie légale de conformité est renouvelée pour une période de deux ans à compter de la date de remplacement du bien.",
  "Le consommateur peut obtenir une réduction du prix d'achat en conservant le bien ou mettre fin au contrat en se faisant rembourser intégralement contre restitution du bien, si :",
  "1° Le professionnel refuse de réparer ou de remplacer le bien ;",
  "2° La réparation ou le remplacement du bien intervient après un délai de trente jours ;",
  "3° La réparation ou le remplacement du bien occasionne un inconvénient majeur pour le consommateur, notamment lorsque le consommateur supporte définitivement les frais de reprise ou d'enlèvement du bien non conforme, ou s'il supporte les frais d'installation du bien réparé ou de remplacement ;",
  "4° La non-conformité du bien persiste en dépit de la tentative de mise en conformité du vendeur restée infructueuse.",
  "Le consommateur a également droit à une réduction du prix du bien ou à la résolution du contrat lorsque le défaut de conformité est si grave qu'il justifie que la réduction du prix ou la résolution du contrat soit immédiate. Le consommateur n'est alors pas tenu de demander la réparation ou le remplacement du bien au préalable.",
  "Le consommateur n'a pas droit à la résolution de la vente si le défaut de conformité est mineur.",
  "Toute période d'immobilisation du bien en vue de sa réparation ou de son remplacement suspend la garantie qui restait à courir jusqu'à la délivrance du bien remis en état.",
  "Les droits mentionnés ci-dessus résultent de l'application des articles L. 217-1 à L. 217-32 du code de la consommation.",
  "Le vendeur qui fait obstacle de mauvaise foi à la mise en œuvre de la garantie légale de conformité encourt une amende civile d'un montant maximal de 300 000 euros, qui peut être porté jusqu'à 10 % du chiffre d'affaires moyen annuel (article L. 241-5 du code de la consommation).",
  "Le consommateur bénéficie également de la garantie légale des vices cachés en application des articles 1641 à 1649 du code civil, pendant une durée de deux ans à compter de la découverte du défaut. Cette garantie donne droit à une réduction de prix si le bien est conservé ou à un remboursement intégral contre restitution du bien.",
];

export type DocumentKind = "devis" | "facture" | "acompte" | "avoir";

export type DocumentLine = { title: string; amount: string; detail: string };

export type DocumentPdfInput = {
  kind: DocumentKind;
  brand: string;
  docTitle: string;
  numberLabel: string;
  issuedLong: string;
  sellerLines: string[];
  clientLines: string[];
  weddingLine: string;
  datesLine: string;
  items: DocumentLine[];
  totalCaption: string;
  totalAmount: string;
  discountLabel?: string;
  vatMention: string;
  payments: { label: string; amount: string }[];
  footerLines: string[];
  legalSections: { title?: string; paragraphs: string[] }[];
  showWarranty: boolean;
  page2Footer: string;
};

const INK = rgb(0.133, 0.141, 0.129);
const MUTED = rgb(0.243, 0.251, 0.231);
const SAGE = rgb(0.42, 0.498, 0.384);
const LINE = rgb(0.898, 0.898, 0.898);
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 48;

let fontBytes: { regular: Uint8Array; light: Uint8Array } | null = null;

function loadFonts() {
  if (!fontBytes) {
    const dir = join(process.cwd(), "src/lib/domain/fonts");
    fontBytes = {
      regular: new Uint8Array(readFileSync(join(dir, "Jost-Regular.ttf"))),
      light: new Uint8Array(readFileSync(join(dir, "Jost-Light.ttf"))),
    };
  }
  return fontBytes;
}

export function formatPdfEuros(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${negative ? "−" : ""}${grouped},${rest} €`;
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  return wrapPdfText(font, text, size, width);
}

function drawLogo(page: PDFPage, x: number, y: number) {
  const cx = x + 11;
  const cy = y + 4;
  page.drawCircle({ x: cx, y: cy, size: 11, borderColor: SAGE, borderWidth: 1.1 });
  page.drawCircle({ x: cx, y: cy, size: 4, borderColor: SAGE, borderWidth: 1.1 });
  const rays: [number, number, number, number][] = [
    [0, 11, 0, 7],
    [0, -11, 0, -7],
    [11, 0, 7, 0],
    [-11, 0, -7, 0],
    [8, 8, 5, 5],
    [-8, -8, -5, -5],
    [8, -8, 5, -5],
    [-8, 8, -5, 5],
  ];
  for (const [x1, y1, x2, y2] of rays) {
    page.drawLine({ start: { x: cx + x1, y: cy + y1 }, end: { x: cx + x2, y: cy + y2 }, thickness: 1, color: SAGE });
  }
}

function drawRight(page: PDFPage, font: PDFFont, text: string, size: number, right: number, y: number, color = INK) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: right - width, y, size, font, color });
}

async function embed(pdf: PDFDocument) {
  pdf.registerFontkit(fontkit);
  const bytes = loadFonts();
  const regular = await pdf.embedFont(bytes.regular, { subset: true });
  const light = await pdf.embedFont(bytes.light, { subset: true });
  return { regular, light };
}

function drawHeader(
  page: PDFPage,
  fonts: { regular: PDFFont; light: PDFFont },
  input: DocumentPdfInput,
  rightTitle: string,
  rightSub: string[],
) {
  drawLogo(page, MARGIN, PAGE_H - 62);
  page.drawText(input.brand, { x: MARGIN + 28, y: PAGE_H - 62, size: 12, font: fonts.regular, color: INK });
  drawRight(page, fonts.regular, rightTitle, 12, PAGE_W - MARGIN, PAGE_H - 58);
  rightSub.forEach((line, index) => {
    drawRight(page, fonts.light, line, 8.5, PAGE_W - MARGIN, PAGE_H - 72 - index * 11, MUTED);
  });
}

export async function buildDocumentPdf(input: DocumentPdfInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const fonts = await embed(pdf);
  const page1 = pdf.addPage([PAGE_W, PAGE_H]);
  drawHeader(page1, fonts, input, input.docTitle, [input.numberLabel, input.issuedLong]);

  const colW = (PAGE_W - MARGIN * 2 - 28) / 2;
  let y = PAGE_H - 168;
  const left = input.sellerLines;
  const right = input.clientLines;
  const rows = Math.max(left.length, right.length);
  for (let i = 0; i < rows; i += 1) {
    const leftLines = left[i] ? wrap(fonts.light, left[i], 8.5, colW) : [];
    const rightLines = right[i] ? wrap(fonts.light, right[i], 8.5, colW) : [];
    const block = Math.max(leftLines.length, rightLines.length, 1);
    for (let row = 0; row < block; row += 1) {
      if (leftLines[row]) page1.drawText(leftLines[row], { x: MARGIN, y, size: 8.5, font: fonts.light, color: MUTED });
      if (rightLines[row]) page1.drawText(rightLines[row], { x: MARGIN + colW + 28, y, size: 8.5, font: fonts.light, color: MUTED });
      y -= 12;
    }
  }

  y -= 36;
  page1.drawText(input.weddingLine, { x: MARGIN, y, size: 12, font: fonts.regular, color: INK });
  y -= 16;
  page1.drawText(input.datesLine, { x: MARGIN, y, size: 8.5, font: fonts.light, color: MUTED });

  y -= 36;
  for (const item of input.items) {
    page1.drawText(item.title, { x: MARGIN, y, size: 12, font: fonts.light, color: INK });
    drawRight(page1, fonts.light, item.amount, 12, PAGE_W - MARGIN, y);
    y -= 14;
    for (const line of wrap(fonts.light, item.detail, 8.5, PAGE_W - MARGIN * 2)) {
      page1.drawText(line, { x: MARGIN, y, size: 8.5, font: fonts.light, color: MUTED });
      y -= 11;
    }
    y -= 16;
  }

  y -= 18;
  page1.drawText(input.totalCaption, { x: MARGIN, y, size: 8.5, font: fonts.light, color: MUTED });
  if (input.discountLabel) {
    drawRight(page1, fonts.light, input.discountLabel, 11, PAGE_W - MARGIN, y, MUTED);
  }
  y -= 58;
  page1.drawText(input.totalAmount, { x: MARGIN, y, size: 64, font: fonts.light, color: INK });
  y -= 18;
  for (const line of wrap(fonts.light, input.vatMention, 8.5, PAGE_W - MARGIN * 2)) {
    page1.drawText(line, { x: MARGIN, y, size: 8.5, font: fonts.light, color: MUTED });
    y -= 11;
  }

  y -= 18;
  for (const payment of input.payments) {
    page1.drawText(payment.label, { x: MARGIN, y, size: 11, font: fonts.light, color: INK });
    drawRight(page1, fonts.light, payment.amount, 11, PAGE_W - MARGIN, y);
    y -= 16;
  }

  const footerTop = 78;
  page1.drawLine({
    start: { x: MARGIN, y: footerTop + 28 },
    end: { x: PAGE_W - MARGIN, y: footerTop + 28 },
    thickness: 0.4,
    color: LINE,
  });
  let fy = footerTop + 14;
  for (const source of input.footerLines) {
    for (const line of wrap(fonts.light, source, 8.5, PAGE_W - MARGIN * 2)) {
      page1.drawText(line, { x: MARGIN, y: fy, size: 8.5, font: fonts.light, color: MUTED });
      fy -= 12;
    }
  }
  page1.drawText("Conditions en pages suivantes", { x: MARGIN, y: 36, size: 8.5, font: fonts.light, color: MUTED });

  const columnsTop = PAGE_H - 108;
  const columnsBottom = 52;
  const gap = 22;
  const width = (PAGE_W - MARGIN * 2 - gap) / 2;
  const size = 7.2;
  const leading = 9.1;
  type Piece = { text: string; font: PDFFont; color: ReturnType<typeof rgb>; gap: number };
  const pieces: Piece[] = [];
  for (const section of input.legalSections) {
    if (section.title) pieces.push({ text: section.title, font: fonts.regular, color: INK, gap: 3 });
    for (const paragraph of section.paragraphs) pieces.push({ text: paragraph, font: fonts.light, color: MUTED, gap: 2 });
    pieces.push({ text: "", font: fonts.light, color: MUTED, gap: 3 });
  }
  const lines: { text: string; font: PDFFont; color: ReturnType<typeof rgb> }[] = [];
  for (const piece of pieces) {
    if (!piece.text) {
      lines.push({ text: "", font: piece.font, color: piece.color });
      continue;
    }
    for (const line of wrap(piece.font, piece.text, size, width)) lines.push({ text: line, font: piece.font, color: piece.color });
  }
  const capacity = Math.max(1, Math.floor((columnsTop - columnsBottom) / leading));
  const perPage = capacity * 2;
  for (let offset = 0; offset < Math.max(lines.length, 1); offset += perPage) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    drawHeader(page, fonts, input, "Conditions et mentions légales", [input.page2Footer.split(" · ")[0] ?? input.numberLabel]);
    const chunk = lines.slice(offset, offset + perPage);
    const split = Math.min(capacity, chunk.length);
    chunk.forEach((line, index) => {
      if (!line.text) return;
      const col = index < split ? 0 : 1;
      const row = index < split ? index : index - split;
      if (row >= capacity) return;
      page.drawText(line.text, {
        x: MARGIN + col * (width + gap),
        y: columnsTop - row * leading,
        size,
        font: line.font,
        color: line.color,
      });
    });
    page.drawText(input.page2Footer, { x: MARGIN, y: 32, size: 8, font: fonts.light, color: MUTED });
  }

  if (input.showWarranty) {
    const boxY = 46;
    const boxH = PAGE_H - 108 - boxY;
    const innerW = (PAGE_W - MARGIN * 2 - 28) / 2;
    const wSize = 8;
    const wLead = 9.4;
    const warrantyLines: string[] = [];
    for (const paragraph of WARRANTY_PARAS) {
      warrantyLines.push(...wrap(fonts.light, paragraph, wSize, innerW));
      warrantyLines.push("");
    }
    const wCap = Math.max(1, Math.floor((boxH - 28) / wLead));
    const perWarrantyPage = wCap * 2;
    for (let offset = 0; offset < Math.max(warrantyLines.length, 1); offset += perWarrantyPage) {
      const warrantyPage = pdf.addPage([PAGE_W, PAGE_H]);
      drawHeader(warrantyPage, fonts, input, "Conditions et mentions légales", [input.page2Footer.split(" · ")[0] ?? input.numberLabel]);
      warrantyPage.drawRectangle({
        x: MARGIN,
        y: boxY,
        width: PAGE_W - MARGIN * 2,
        height: boxH,
        borderColor: SAGE,
        borderWidth: 0.8,
      });
      warrantyPage.drawText(offset === 0 ? WARRANTY_TITLE : `${WARRANTY_TITLE} (suite)`, {
        x: MARGIN + 10,
        y: boxY + boxH - 14,
        size: 9,
        font: fonts.regular,
        color: INK,
      });
      const chunk = warrantyLines.slice(offset, offset + perWarrantyPage);
      chunk.forEach((line, index) => {
        if (!line) return;
        const col = index < wCap ? 0 : 1;
        const row = index < wCap ? index : index - wCap;
        if (row >= wCap) return;
        warrantyPage.drawText(line, {
          x: MARGIN + 10 + col * (innerW + 8),
          y: boxY + boxH - 26 - row * wLead,
          size: wSize,
          font: fonts.light,
          color: MUTED,
        });
      });
      warrantyPage.drawText(input.page2Footer, { x: MARGIN, y: 32, size: 8, font: fonts.light, color: MUTED });
    }
  }

  const totalPages = pdf.getPageCount();
  pdf.getPages().forEach((page, index) => {
    drawRight(page, fonts.light, `${index + 1} / ${totalPages}`, 8, PAGE_W - MARGIN, index === 0 ? 36 : 32, MUTED);
  });

  return pdf.save();
}

export function depositCents(total: number): number {
  return Math.round(total * 0.3);
}

export function addDaysIso(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function shortFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export function longFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(date);
}
