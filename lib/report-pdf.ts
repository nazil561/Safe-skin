import appMetadata from "../package.json" with { type: "json" };
import type { CheckInput, MatchResult } from "./check-contract.ts";
import { rulesMetadata } from "./matcher.ts";

type ReportLine = { text: string; bold?: boolean };

const LINE_WIDTH = 82;
const BODY_LINES_PER_PAGE = 45;

const CP1252_SPECIALS = new Map<number, number>([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84],
  [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88],
  [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93],
  [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

const ASCII_PUNCTUATION = new Map<number, string>([
  [0x00b7, "-"], [0x2013, "-"], [0x2014, "-"], [0x2018, "'"],
  [0x2019, "'"], [0x201c, '"'], [0x201d, '"'], [0x2022, "-"],
  [0x2026, "..."], [0x2032, "'"], [0x2033, '"'],
]);

function splitAtWidth(text: string, width: number): string[] {
  let remaining = text;
  const lines: string[] = [];
  while (Array.from(remaining).length > width) {
    const characters = Array.from(remaining);
    let breakAt = -1;
    for (let index = width; index > 0; index--) {
      if (characters[index] === " ") {
        breakAt = index;
        break;
      }
    }
    if (breakAt < 1) breakAt = width;
    lines.push(characters.slice(0, breakAt).join("").trimEnd());
    remaining = characters.slice(breakAt).join("").trimStart();
  }
  lines.push(remaining);
  return lines;
}

function addWrapped(lines: ReportLine[], text: string, bold = false): void {
  for (const paragraph of text.split(/\r\n|\r|\n/)) {
    for (const part of splitAtWidth(paragraph, LINE_WIDTH)) lines.push({ text: part, bold });
  }
}

function addSection(lines: ReportLine[], title: string): void {
  lines.push({ text: "", bold: false });
  lines.push({ text: title, bold: true });
}

function cp1252CodePoint(codePoint: number): number | null {
  if (codePoint <= 0x7f || (codePoint >= 0xa0 && codePoint <= 0xff)) return codePoint;
  return CP1252_SPECIALS.get(codePoint) ?? null;
}

function pdfString(text: string): string {
  let escaped = "";
  for (const character of text) {
    const codePoint = character.codePointAt(0)!;
    const byte = cp1252CodePoint(codePoint);
    const asciiPunctuation = ASCII_PUNCTUATION.get(codePoint);
    if (asciiPunctuation) {
      escaped += asciiPunctuation;
    } else if (byte === null) {
      escaped += `[U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}]`;
    } else if (byte === 0x5c || byte === 0x28 || byte === 0x29) {
      escaped += `\\${String.fromCharCode(byte)}`;
    } else if (byte < 0x20 || byte === 0x7f) {
      escaped += " ";
    } else {
      escaped += String.fromCharCode(byte);
    }
  }
  return `(${escaped})`;
}

function pdfPageContent(lines: ReportLine[], pageNumber: number, pageCount: number): Buffer {
  const commands = [
    "BT /F2 16 Tf 54 760 Td (SafeSkin label review report) Tj ET",
    "BT /F1 8 Tf 54 746 Td (Educational label-text review) Tj ET",
    "0.75 G 54 738 m 558 738 l S",
  ];

  let y = 720;
  for (const line of lines) {
    commands.push(`BT /${line.bold ? "F2" : "F1"} 10 Tf 54 ${y} Td ${pdfString(line.text)} Tj ET`);
    y -= 13;
  }

  commands.push("0.75 G 54 54 m 558 54 l S");
  commands.push(`BT /F1 8 Tf 54 39 Td ${pdfString(`Page ${pageNumber} of ${pageCount} · Educational use only`)} Tj ET`);
  return Buffer.from(commands.join("\n"), "latin1");
}

function makePdf(pages: Buffer[]): Uint8Array {
  const chunks: Buffer[] = [];
  let byteOffset = 0;
  const offsets: number[] = [0];
  const append = (chunk: Buffer) => {
    chunks.push(chunk);
    byteOffset += chunk.byteLength;
  };
  const addObject = (id: number, body: Buffer | string) => {
    offsets[id] = byteOffset;
    append(Buffer.from(`${id} 0 obj\n`, "ascii"));
    append(typeof body === "string" ? Buffer.from(body, "ascii") : body);
    append(Buffer.from("\nendobj\n", "ascii"));
  };

  append(Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary"));
  const pageObjectIds = pages.map((_, index) => 5 + index * 2);
  const lastObjectId = pages.length ? pageObjectIds.at(-1)! + 1 : 4;

  addObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
  addObject(2, `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  addObject(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  addObject(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

  pages.forEach((content, index) => {
    const pageId = pageObjectIds[index];
    const contentId = pageId + 1;
    addObject(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    addObject(contentId, Buffer.concat([
      Buffer.from(`<< /Length ${content.byteLength} >>\nstream\n`, "ascii"),
      content,
      Buffer.from("\nendstream", "ascii"),
    ]));
  });

  const xrefOffset = byteOffset;
  const xref = ["xref", `0 ${lastObjectId + 1}`, "0000000000 65535 f "];
  for (let id = 1; id <= lastObjectId; id++) xref.push(`${String(offsets[id]).padStart(10, "0")} 00000 n `);
  append(Buffer.from(`${xref.join("\n")}\ntrailer\n<< /Size ${lastObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`, "ascii"));
  return new Uint8Array(Buffer.concat(chunks));
}

export function buildReportPdf(input: CheckInput, result: MatchResult, generatedAt = new Date()): Uint8Array {
  const lines: ReportLine[] = [];
  addWrapped(lines, `Generated (UTC): ${generatedAt.toISOString()}`);
  addWrapped(lines, `App version: ${appMetadata.version}`);
  addWrapped(lines, `Rules version: ${result.rules_version}`);
  addWrapped(lines, `Jurisdiction: ${rulesMetadata.jurisdiction}`);
  addWrapped(lines, `Rules review date: ${rulesMetadata.review_date}`);
  addWrapped(lines, `Rules status: ${rulesMetadata.status_note}`);

  addSection(lines, "CHECK DETAILS");
  addWrapped(lines, `Ingredient panel present/readable: ${input.has_panel ? "Yes" : "No"}`);
  addWrapped(lines, `Product prescribed/dispensed for the user: ${input.prescribed === "yes" ? "Yes" : input.prescribed === "no" ? "No" : "Not sure"}`);

  addSection(lines, "CONFIRMED INGREDIENT-PANEL TEXT");
  addWrapped(lines, input.confirmed_text || "[No confirmed ingredient text provided]");

  addSection(lines, "RESULT");
  addWrapped(lines, `Top category: ${result.top_category}`, true);
  result.flags.forEach((flag, index) => {
    addSection(lines, `Finding ${index + 1}: ${flag.name} (${flag.rule_id})`);
    addWrapped(lines, `Category: ${flag.category}`);
    if (flag.matched_text) addWrapped(lines, `Matched label text: ${flag.matched_text}`);
    addWrapped(lines, `Match type: ${flag.match_type}; needs review: ${flag.needs_review ? "Yes" : "No"}`);
    addWrapped(lines, `Source verification status: ${flag.source_status}`);
    addWrapped(lines, `Approved rule wording: ${flag.text}`);
    addWrapped(lines, `Source: ${flag.source}`);
  });

  addSection(lines, "LIMITATIONS");
  addWrapped(lines, rulesMetadata.disclaimer);
  addWrapped(lines, "This report is not a diagnosis, product-composition test, or clinical validation. Confirm the product label and consult a qualified pharmacist or clinician for personal advice.");
  if (lines.some((line) => Array.from(line.text).some((character) => cp1252CodePoint(character.codePointAt(0)!) === null))) {
    addWrapped(lines, "PDF font note: characters outside Windows-1252 are shown as [U+XXXX] code-point markers.");
  }

  const pageCount = Math.max(1, Math.ceil(lines.length / BODY_LINES_PER_PAGE));
  const pages = Array.from({ length: pageCount }, (_, page) =>
    pdfPageContent(lines.slice(page * BODY_LINES_PER_PAGE, (page + 1) * BODY_LINES_PER_PAGE), page + 1, pageCount),
  );
  return makePdf(pages);
}
