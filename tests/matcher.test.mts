import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import fixtures from "./fixtures/reference-cases.json" with { type: "json" };
import database from "../data/rules_v2.3.json" with { type: "json" };
import { matchIngredients, RULES_VERSION } from "../lib/matcher.ts";
import type { CheckInput } from "../lib/check-contract.ts";

test("the clinical rules are a byte-identical copy of the downloaded master", () => {
  const bytes = readFileSync(new URL("../data/rules_v2.3.json", import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "0df8805b4cf64120a797db357cff26ed82cb9cb1d2b29a6ea4c3d3560b140df1");
});

for (const fixture of fixtures) {
  test(`Python reference: ${fixture.name}`, () => {
    const input = fixture.input as CheckInput;
    const original = structuredClone(input);
    const actual = matchIngredients(input);
    assert.deepEqual(input, original, "comparison must not mutate confirmed text");
    assert.equal(actual.rules_version, RULES_VERSION);
    assert.equal(actual.top_category, fixture.expected.top_category);
    const withoutSources = actual.flags.map(({ source, ...flag }) => {
      const rule = database.rules.find((entry) => entry.id === flag.rule_id)!;
      assert.equal(source, rule.source);
      return flag;
    });
    assert.deepEqual(withoutSources, fixture.expected.flags);
  });
}

test("prescribed guidance is exact master copy and mercury/missing labels remain warnings", () => {
  for (const answer of ["yes", "no", "not_sure"] as const) {
    const steroid = matchIngredients({ confirmed_text: "Clobetasol propionate", has_panel: true, prescribed: answer });
    const rule = database.rules.find((entry) => entry.id === "STER-001")!;
    assert.equal(steroid.flags[0].text, answer === "yes" ? database.context_question.prescribed_text : rule.text_cosmetic);
    const mercury = matchIngredients({ confirmed_text: "Mercury", has_panel: true, prescribed: answer });
    assert.equal(mercury.flags[0].text, database.rules.find((entry) => entry.id === "HG-001")!.text_cosmetic);
    const unlisted = matchIngredients({ confirmed_text: "", has_panel: false, prescribed: answer });
    assert.equal(unlisted.flags[0].text, database.rules.find((entry) => entry.id === "UNLIST-001")!.text_cosmetic);
  }
});
