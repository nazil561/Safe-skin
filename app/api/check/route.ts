import { CheckRequestError, readCheckInput } from "../../../lib/check-request.ts";
import { matchIngredients } from "../../../lib/matcher.ts";

export async function POST(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  try {
    const input = await readCheckInput(request);
    return Response.json(matchIngredients(input), { headers });
  } catch (error) {
    if (error instanceof CheckRequestError) {
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers });
    }
    // Do not log or echo ingredient text, uploaded data, or internal exceptions.
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "The label check could not be completed." } }, { status: 500, headers });
  }
}
