/**
 * Typed errors used across the app. Each carries a stable machine-readable
 * code and an HTTP status so route handlers and server actions can map them
 * to responses without guessing.
 */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 500, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
  }
}

/** Input failed validation; `fieldErrors` maps field names to messages. */
export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string>;

  constructor(fieldErrors: Record<string, string>, message = "Some fields need attention.") {
    super("VALIDATION_FAILED", message, 400);
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends AppError {
  constructor(what: string) {
    super("NOT_FOUND", `${what} was not found.`, 404);
  }
}

/** A chapter's years overlap another chapter (FR6.2). */
export class ChapterOverlapError extends AppError {
  readonly overlappingTitle: string;

  constructor(overlappingTitle: string) {
    super("CHAPTER_OVERLAP", `These years overlap the chapter "${overlappingTitle}".`, 409);
    this.overlappingTitle = overlappingTitle;
  }
}

export class UnauthorizedError extends AppError {
  constructor() {
    super("UNAUTHORIZED", "Please sign in.", 401);
  }
}

/** The database could not be opened, migrated or written. */
export class DatabaseError extends AppError {
  constructor(message: string, cause?: unknown) {
    super("DATABASE_ERROR", message, 500, { cause });
  }
}

/** The photo store could not save, read or delete a file. */
export class StorageError extends AppError {
  constructor(message: string, cause?: unknown) {
    super("STORAGE_ERROR", message, 500, { cause });
  }
}

/** A required environment variable is missing or unusable (NFR7). */
export class ConfigError extends AppError {
  constructor(message: string) {
    super("CONFIG_ERROR", message, 500);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
