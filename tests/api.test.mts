import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../app/api/check/route.ts";
import { GET } from "../app/api/health/route.ts";
import { MAX_REQUEST_BYTES, MAX_TEXT_LENGTH } from "../lib/check-request.ts";

const valid = { confirmed_text: "Aqua, Clobetasol Propionate", has_panel: true, prescribed: "no" };
function request(value: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/check", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(value),
  });
}

test("check returns the agreed shape, rule IDs, sources and version with no-store", async () => {
  const response = await POST(request(valid));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  const result = await response.json();
  assert.equal(result.top_category, "RED_PRESCRIPTION_STEROID");
  assert.equal(result.rules_version, "2.3");
  assert.equal(result.flags[0].rule_id, "STER-001");
  assert.equal(result.flags[0].source_status, "verified");
  assert.ok(result.flags[0].source);
});

test("health exposes service/rules metadata but no patient input", async () => {
  const response = await GET();
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(body.rules_version, "2.3");
  assert.equal(body.status, "ok");
  assert.ok(body.disclaimer.includes("Cannot detect undeclared"));
});

for (const [name, value] of [
  ["null", null], ["array", []], ["missing fields", {}],
  ["unconfirmed OCR field", { raw_text: "Mercury", has_panel: true, prescribed: "no" }],
  ["wrong text type", { ...valid, confirmed_text: 42 }],
  ["too much text", { ...valid, confirmed_text: "x".repeat(MAX_TEXT_LENGTH + 1) }],
  ["string boolean", { ...valid, has_panel: "false" }],
  ["missing prescription answer", { confirmed_text: "Mercury", has_panel: true }],
  ["invalid prescription answer", { ...valid, prescribed: "maybe" }],
  ["client-supplied flags", { ...valid, flags: [] }],
  ["photo data", { ...valid, photo: "private-image" }],
] as const) {
  test(`invalid input rejected: ${name}`, async () => {
    const response = await POST(request(value));
    assert.equal(response.status, 422);
    const body = await response.json();
    assert.equal(body.error.code, "INVALID_INPUT");
    assert.equal("flags" in body, false);
    assert.equal(JSON.stringify(body).includes("private-image"), false);
  });
}

test("wrong media type and malformed JSON have distinct client errors", async () => {
  assert.equal((await POST(request(valid, { "Content-Type": "text/plain" }))).status, 415);
  const broken = new Request("http://localhost/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
  const response = await POST(broken);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "INVALID_JSON");
});

test("actual body size is limited even without Content-Length", async () => {
  const response = await POST(request({ ...valid, confirmed_text: "x".repeat(MAX_REQUEST_BYTES) }));
  assert.equal(response.status, 413);
});

test("Content-Length cannot bypass or inflate the stream limit", async () => {
  assert.equal((await POST(request(valid, { "Content-Length": String(MAX_REQUEST_BYTES + 1) }))).status, 413);
  assert.equal((await POST(request({ ...valid, confirmed_text: "x".repeat(MAX_REQUEST_BYTES) }, { "Content-Length": "1" }))).status, 413);
});

test("empty/missing labels route to unverifiable for every prescribed answer", async () => {
  for (const prescribed of ["yes", "no", "not_sure"]) {
    const response = await POST(request({ confirmed_text: "", has_panel: false, prescribed }));
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.top_category, "AMBER_UNLISTED");
    assert.equal(result.flags[0].rule_id, "UNLIST-001");
  }
});
