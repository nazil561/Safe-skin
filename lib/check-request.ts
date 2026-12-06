import type { CheckInput } from "./check-contract.ts";

export const MAX_TEXT_LENGTH = 8_000;
export const MAX_REQUEST_BYTES = 32_768;

export class CheckRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Bound the actual stream, not just an optional/untrusted Content-Length header. */
async function readBody(request: Request): Promise<string> {
  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_REQUEST_BYTES) throw new CheckRequestError(413, "BODY_TOO_LARGE", "Request body is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new CheckRequestError(400, "INVALID_JSON", "A JSON request body is required.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw new CheckRequestError(413, "BODY_TOO_LARGE", "Request body is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder().decode(body);
}

export async function readCheckInput(request: Request): Promise<CheckInput> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new CheckRequestError(415, "UNSUPPORTED_MEDIA_TYPE", "Send an application/json request.");
  }
  let value: unknown;
  try {
    value = JSON.parse(await readBody(request));
  } catch (error) {
    if (error instanceof CheckRequestError) throw error;
    throw new CheckRequestError(400, "INVALID_JSON", "The request body must be valid JSON.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new CheckRequestError(422, "INVALID_INPUT", "Send confirmed_text, has_panel and prescribed.");
  }
  const input = value as Record<string, unknown>;
  const allowed = new Set(["confirmed_text", "has_panel", "prescribed"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) {
    throw new CheckRequestError(422, "INVALID_INPUT", "Only confirmed_text, has_panel and prescribed are accepted; do not send photos or raw OCR.");
  }
  if (typeof input.confirmed_text !== "string" || input.confirmed_text.length > MAX_TEXT_LENGTH) {
    throw new CheckRequestError(422, "INVALID_INPUT", `confirmed_text must be a string of at most ${MAX_TEXT_LENGTH} characters.`);
  }
  if (typeof input.has_panel !== "boolean") {
    throw new CheckRequestError(422, "INVALID_INPUT", "has_panel must be a boolean.");
  }
  if (input.prescribed !== "yes" && input.prescribed !== "no" && input.prescribed !== "not_sure") {
    throw new CheckRequestError(422, "INVALID_INPUT", "prescribed must be yes, no or not_sure.");
  }
  return { confirmed_text: input.confirmed_text, has_panel: input.has_panel, prescribed: input.prescribed };
}
