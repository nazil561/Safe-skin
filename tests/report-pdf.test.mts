import assert from "node:assert/strict";
import { test } from "node:test";
import { matchIngredients } from "../lib/matcher.ts";
import { buildReportPdf } from "../lib/report-pdf.ts";

test("PDF has valid cross-reference offsets and preserves Windows-1252 label characters", () => {
  const input = { confirmed_text: "Café – Glycerin", has_panel: true, prescribed: "no" as const };
  const result = matchIngredients(input);
  const bytes = Buffer.from(buildReportPdf(input, result, new Date("2026-12-04T12:00:00.000Z")));
  const pdf = bytes.toString("latin1");
  const startXref = Number(pdf.match(/startxref\n(\d+)\n%%EOF/)?.[1]);

  assert.equal(pdf.slice(0, 8), "%PDF-1.4");
  assert.ok(Number.isInteger(startXref));
  assert.equal(pdf.slice(startXref, startXref + 4), "xref");
  assert.ok(pdf.includes("Caf\u00e9 - Glycerin"));
  assert.ok(pdf.includes("Generated \\(UTC\\): 2026-12-04T12:00:00.000Z"));
  assert.ok(pdf.includes("Rules version: 2.3"));
});

test("long reports paginate and mark unsupported glyphs instead of silently dropping them", () => {
  const input = { confirmed_text: `${"Aqua ".repeat(1_600)}\n水`, has_panel: true, prescribed: "not_sure" as const };
  const result = matchIngredients(input);
  const pdf = Buffer.from(buildReportPdf(input, result, new Date("2026-12-04T12:00:00.000Z"))).toString("latin1");

  assert.ok((pdf.match(/\/Type \/Page\b/g) ?? []).length > 1);
  assert.ok(pdf.includes("[U+6C34]"));
  assert.ok(pdf.includes("characters outside Windows-1252"));
});
