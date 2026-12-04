"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clearedSessionCookie } from "@/lib/auth/session";
import { isProduction } from "@/lib/env";

/** Signs out: replaces the session cookie with an expired one (FR1.4). */
export async function signOutAction(): Promise<void> {
  const { name, value, ...options } = clearedSessionCookie(isProduction());
  const store = await cookies();
  store.set(name, value, options);
  redirect("/login");
}
