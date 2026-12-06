import appMetadata from "../../../package.json" with { type: "json" };
import { CheckRequestError, readCheckInput } from "../../../lib/check-request.ts";
import { matchIngredients } from "../../../lib/matcher.ts";
import { buildReportPdf } from "../../../lib/report-pdf.ts";

const baseHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function POST(request: Request): Promise<Response> {
  try {
    const input = await readCheckInput(request);
    const result = matchIngredients(input);
    const pdf = buildReportPdf(input, result);
    const responseBody = new ArrayBuffer(pdf.byteLength);
    new Uint8Array(responseBody).set(pdf);
    return new Response(responseBody, {
      headers: {
        ...baseHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="safeskin-report.pdf"',
        "X-SafeSkin-App-Version": appMetadata.version,
        "X-SafeSkin-Rules-Version": result.rules_version,
      },
    });
  } catch (error) {
    if (error instanceof CheckRequestError) {
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: baseHeaders });
    }
    // Do not log or echo ingredient text, uploaded data, or internal exceptions.
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "The report could not be generated." } }, { status: 500, headers: baseHeaders });
  }
}
