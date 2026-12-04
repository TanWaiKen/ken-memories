import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

/**
 * First line of defence for FR1.2: without a valid session, pages redirect to
 * /login and API requests get 401. Every server action and route handler
 * checks the session again itself (see src/lib/auth/guard.ts).
 */

const PUBLIC_PATHS = new Set(["/login"]);

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname);
}

async function isSignedIn(request: NextRequest): Promise<boolean> {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    console.error(JSON.stringify({ level: "ERROR", message: "SESSION_SECRET is missing or too short" }));
    return false;
  }
  return verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, secret);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  if (await isSignedIn(request)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in." } },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/") loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
