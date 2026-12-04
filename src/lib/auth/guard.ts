import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionSecret } from "../env";
import { UnauthorizedError } from "../errors";
import { SESSION_COOKIE, verifySessionToken } from "./session";

/**
 * Session checks used inside pages, server actions and route handlers (FR1.2).
 * The request interceptor (src/proxy.ts) is only the first line of defence;
 * every server entry point checks again with one of these.
 */

export async function hasValidSession(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value, getSessionSecret());
}

/** For pages and data loading: send a visitor without a session to sign-in. */
export async function requireSessionOrRedirect(): Promise<void> {
  if (!(await hasValidSession())) redirect("/login");
}

/** For server actions: refuse without a session. */
export async function assertSession(): Promise<void> {
  if (!(await hasValidSession())) throw new UnauthorizedError();
}

/** For route handlers that read the cookie straight from the request. */
export async function isRequestAuthenticated(
  request: { cookies: { get(name: string): { value: string } | undefined } },
  secret: string,
): Promise<boolean> {
  return verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, secret);
}
