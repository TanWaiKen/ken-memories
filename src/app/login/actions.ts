"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { handleLogin, type LoginFormState } from "@/lib/api/loginHandler";
import { getDb } from "@/lib/db/client";
import { getOwnerPasswordHash, getSessionSecret, isProduction } from "@/lib/env";

/** Only same-site paths are followed after sign-in. */
function safeNext(value: FormDataEntryValue | null): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  return value;
}

/** Sign-in form action (FR1.1, FR1.3). */
export async function loginAction(_previous: LoginFormState, form: FormData): Promise<LoginFormState> {
  const cookieStore = await cookies();
  const state = await handleLogin(
    {
      getDb,
      getPasswordHash: getOwnerPasswordHash,
      getSessionSecret,
      setCookie: ({ name, value, ...options }) => {
        cookieStore.set(name, value, options);
      },
      secureCookies: isProduction(),
    },
    form,
    await headers(),
  );
  if (state.status === "success") redirect(safeNext(form.get("next")));
  return state;
}
