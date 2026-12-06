import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const socket = createServer();
await new Promise((resolve, reject) => { socket.once("error", reject); socket.listen(0, "127.0.0.1", resolve); });
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
});
let output = "";
let checks = 0;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Server did not become ready:\n${output}`)), 30_000);
    const cleanup = () => { clearTimeout(timeout); server.off("exit", failed); server.off("error", errored); };
    function failed(code) { cleanup(); reject(new Error(`Server exited (${code}):\n${output}`)); }
    function errored(error) { cleanup(); reject(error); }
    function capture(chunk) {
      output += chunk.toString();
      if (/Ready in/.test(output)) { cleanup(); resolve(); }
    }
    server.once("error", errored);
    server.once("exit", failed);
    server.stdout.on("data", capture);
    server.stderr.on("data", capture);
  });
  const base = `http://127.0.0.1:${port}`;
  const fetchLocal = (path, options = {}) => fetch(`${base}${path}`, { ...options, signal: AbortSignal.timeout(10_000) });
  const post = (body, contentType = "application/json") => fetchLocal("/api/check", {
    method: "POST", headers: { "Content-Type": contentType }, body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const postReport = (body, contentType = "application/json") => fetchLocal("/api/report", {
    method: "POST", headers: { "Content-Type": contentType }, body: typeof body === "string" ? body : JSON.stringify(body),
  });

  const health = await fetchLocal("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("cache-control"), "no-store");
  assert.equal((await health.json()).rules_version, "2.3");
  checks++;

  for (const [text, panel, prescribed, expectedRule] of [
    ["Aqua, Betamethasone", true, "no", "STER-002B"],
    ["Aqua, Betamethasone Dipropionate", true, "no", "STER-003"],
    ["Aqua, Clobetasoi Propionate", true, "no", "STER-001"],
    ["Hydrocortisone Acetate", true, "yes", "STER-006"],
    ["Ammoniated Mercury", true, "yes", "HG-002"],
    ["", false, "yes", "UNLIST-001"],
    ["Aqua, Pyridoxine HCl, Glycerin", true, "not_sure", "GREEN-001"],
  ]) {
    const response = await post({ confirmed_text: text, has_panel: panel, prescribed });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const result = await response.json();
    assert.equal(result.rules_version, "2.3");
    assert.deepEqual(result.flags.map((flag) => flag.rule_id), [expectedRule]);
    assert.ok(result.flags[0].source);
    if (text.includes("Clobetasoi")) assert.equal(result.flags[0].needs_review, true);
    if (expectedRule === "STER-006") assert.match(result.flags[0].text, /^Since a doctor prescribed/);
    if (expectedRule === "HG-002") assert.match(result.flags[0].text, /Stop applying/);
    checks++;
  }
  assert.equal((await fetchLocal("/api/check")).status, 405); checks++;
  assert.equal((await post("{")).status, 400); checks++;
  assert.equal((await post({ raw_text: "Mercury", has_panel: true, prescribed: "no" })).status, 422); checks++;
  assert.equal((await post("x".repeat(33_000))).status, 413); checks++;
  assert.equal((await post("{}", "text/plain")).status, 415); checks++;
  const report = await postReport({ confirmed_text: "Aqua, Clobetasol Propionate", has_panel: true, prescribed: "no" });
  assert.equal(report.status, 200);
  assert.equal(report.headers.get("content-type"), "application/pdf");
  assert.equal(report.headers.get("cache-control"), "no-store");
  assert.equal(report.headers.get("content-disposition"), 'attachment; filename="safeskin-report.pdf"');
  const pdf = Buffer.from(await report.arrayBuffer()).toString("latin1");
  assert.equal(pdf.slice(0, 8), "%PDF-1.4");
  assert.ok(pdf.includes("Aqua, Clobetasol Propionate"));
  assert.ok(pdf.includes("PS 3228-2017"));
  checks++;
  assert.equal((await fetchLocal("/api/report")).status, 405); checks++;
  assert.equal((await postReport({ confirmed_text: "Mercury", has_panel: true, prescribed: "no", flags: [] })).status, 422); checks++;
  for (const path of ["/", "/check", "/check/prescribed", "/check/result", "/history", "/skin", "/eval"]) {
    const response = await fetchLocal(path);
    assert.equal(response.status, 200, `${path} must still serve`);
    await response.arrayBuffer();
    checks++;
  }
  console.log(`${checks}/${checks} built-app HTTP smoke checks passed. Temporary local server stopped.`);
} finally {
  if (server.exitCode === null) {
    const stopped = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await stopped;
  }
}
