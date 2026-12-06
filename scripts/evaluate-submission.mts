import { performance } from "node:perf_hooks";
import { EVAL_CASES, SAMPLES } from "../lib/samples.ts";

const origin = new URL(process.env.SAFESKIN_TEST_URL ?? "https://safeskin-five.vercel.app").origin;
const observations: { pass: number; name: string; expected: string; actual: string; seconds: number; needs_review: boolean }[] = [];
await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(15_000) });
for (let pass = 1; pass <= 3; pass++) {
  for (const example of EVAL_CASES) {
    const sample = SAMPLES[example.i];
    const started = performance.now();
    const response = await fetch(`${origin}/api/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed_text: sample.text, has_panel: sample.hasPanel, prescribed: example.prescribed }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Check failed with HTTP ${response.status}`);
    const result = await response.json() as { top_category: string; flags: { needs_review: boolean }[] };
    observations.push({
      pass, name: example.name, expected: example.expected, actual: result.top_category.split("_")[0],
      seconds: Number(((performance.now() - started) / 1000).toFixed(4)),
      needs_review: result.flags.some((flag) => flag.needs_review),
    });
  }
}
const times = observations.map((row) => row.seconds).sort((a, b) => a - b);
console.log(JSON.stringify({
  measured_at: new Date().toISOString(), origin,
  metric: "API round-trip seconds per confirmed label check, including network and JSON parsing; excludes OCR, human review and PDF",
  cases: EVAL_CASES.length, repeats: 3, requests: observations.length,
  median_seconds: times[Math.floor(times.length / 2)], min_seconds: times[0], max_seconds: times.at(-1),
  first_pass_tier_matches: observations.slice(0, EVAL_CASES.length).filter((row) => row.actual === row.expected).length,
  limitation: "Development examples, not a held-out clinical dataset. Known Triple combo failure is retained.",
  rows: observations,
}, null, 2));
