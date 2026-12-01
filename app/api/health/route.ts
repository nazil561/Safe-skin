import { rulesMetadata } from "../../../lib/matcher.ts";

export async function GET(): Promise<Response> {
  return Response.json({
    status: "ok",
    service: "safeskin",
    rules_version: rulesMetadata.version,
    jurisdiction: rulesMetadata.jurisdiction,
    disclaimer: rulesMetadata.disclaimer,
  }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
