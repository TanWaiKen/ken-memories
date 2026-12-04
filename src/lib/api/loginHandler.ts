import { attemptLogin } from "../auth/login";
import { MAX_PASSWORD_LENGTH } from "../auth/password";
import { clientIp } from "../auth/rateLimit";
import { sessionCookie, type SessionCookie } from "../auth/session";
import type { Db } from "../db/types";
import type { MessageKey } from "../i18n/dictionaries";
import { logError } from "./http";

export type LoginFormState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; messageKey: MessageKey; vars?: Record<string, number> };

export interface LoginHandlerDeps {
  getDb: () => Promise<Db>;
  getPasswordHash: () => string;
  getSessionSecret: () => string;
  setCookie: (cookie: SessionCookie) => void | Promise<void>;
  secureCookies: boolean;
  now?: Date;
}

/**
 * The sign-in form's server logic (FR1.1, FR1.3): validates the field,
 * applies the rate limit, checks the password and sets the session cookie.
 */
export async function handleLogin(deps: LoginHandlerDeps, form: FormData, headers: Headers): Promise<LoginFormState> {
  const raw = form.get("password");
  const password = typeof raw === "string" ? raw : "";
  if (password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    return { status: "error", messageKey: "login.invalid" };
  }
  try {
    const result = await attemptLogin(
      {
        db: await deps.getDb(),
        passwordHash: deps.getPasswordHash(),
        sessionSecret: deps.getSessionSecret(),
        now: deps.now,
      },
      clientIp(headers),
      password,
    );
    if (result.ok) {
      await deps.setCookie(sessionCookie(result.token, deps.secureCookies));
      return { status: "success" };
    }
    if (result.reason === "blocked") {
      return { status: "error", messageKey: "login.blocked", vars: { minutes: Math.ceil(result.retryAfterMs / 60_000) } };
    }
    return { status: "error", messageKey: "login.invalid" };
  } catch (error) {
    logError(error, "Sign-in");
    return { status: "error", messageKey: "login.error" };
  }
}
