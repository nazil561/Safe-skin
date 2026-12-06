import assert from "node:assert/strict";

const origin = new URL(process.env.SAFESKIN_TEST_URL ?? "https://safeskin-five.vercel.app").origin;
const request = (path, options = {}) => fetch(`${origin}${path}`, { ...options, signal: AbortSignal.timeout(20_000) });
const input = { confirmed_text: "Aqua, Clobetasol Propionate", has_panel: true, prescribed: "no" };
const post = (path, value) => request(path, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
});
let checks = 0;

for (const path of ["/", "/check", "/check/prescribed", "/check/result", "/history", "/skin", "/eval"]) {
  const response = await request(path);
  assert.equal(response.status, 200, `${path} must be publicly reachable`);
  assert.ok(response.headers.get("content-type")?.includes("text/html"));
  await response.arrayBuffer();
  checks++;
}
const health = await request("/api/health");
assert.equal(health.status, 200);
assert.equal((await health.json()).rules_version, "2.3");
checks++;

for (const [value, rule] of [
  [input, "STER-001"],
  [{ ...input, confirmed_text: "Aqua, Mercury", prescribed: "yes" }, "HG-001"],
  [{ ...input, confirmed_text: "Aqua, Glycerin" }, "GREEN-001"],
  [{ ...input, confirmed_text: "", has_panel: false }, "UNLIST-001"],
]) {
  const response = await post("/api/check", value);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const result = await response.json();
  assert.equal(result.flags[0].rule_id, rule);
  checks++;
}

const report = await post("/api/report", input);
assert.equal(report.status, 200);
assert.ok(report.headers.get("content-type")?.startsWith("application/pdf"));
assert.equal(report.headers.get("cache-control"), "no-store");
assert.equal(Buffer.from(await report.arrayBuffer()).subarray(0, 8).toString(), "%PDF-1.4");
checks++;

assert.equal((await post("/api/check", { ...input, raw_ocr: "synthetic test" })).status, 422); checks++;
assert.equal((await request("/api/report")).status, 405); checks++;
console.log(`${checks}/${checks} public deployment HTTP checks passed at ${origin}. Synthetic labels only.`);
