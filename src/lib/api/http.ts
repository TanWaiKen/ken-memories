import { randomUUID } from "node:crypto";
import { ChapterOverlapError, isAppError, ValidationError } from "../errors";

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
    requestId: string;
  };
}

/** Consistent JSON error envelope for every API route. */
export function jsonError(status: number, code: string, message: string, details?: Record<string, string>): Response {
  const body: ErrorBody = { error: { code, message, details, requestId: randomUUID() } };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function unauthorized(): Response {
  return jsonError(401, "UNAUTHORIZED", "Please sign in.");
}

/**
 * Maps a thrown error to a response. Known application errors keep their
 * status; anything else is logged with its request id and returned as 500
 * without internal details.
 */
export function errorResponse(error: unknown, context: string): Response {
  if (error instanceof ValidationError) {
    return jsonError(400, error.code, error.message, error.fieldErrors);
  }
  if (error instanceof ChapterOverlapError) {
    return jsonError(409, error.code, error.message);
  }
  if (isAppError(error) && error.status < 500) {
    return jsonError(error.status, error.code, error.message);
  }
  logError(error, context);
  return jsonError(500, "SERVER_ERROR", "Something went wrong. Please try again.");
}

/** Structured error log for failures at an integration boundary. */
export function logError(error: unknown, context: string): void {
  console.error(
    JSON.stringify({
      level: "ERROR",
      message: `${context} failed`,
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
      cause: error instanceof Error && error.cause ? String(error.cause) : undefined,
    }),
  );
}
