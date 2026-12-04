"use client";

import { useActionState } from "react";
import { Character } from "@/components/story/Character";
import { useI18n } from "@/components/ui/I18nProvider";
import { LangSwitch } from "@/components/ui/LangSwitch";
import type { LoginFormState } from "@/lib/api/loginHandler";
import { DEFAULT_LOOK } from "@/lib/domain/themes";
import { loginAction } from "./actions";

const INITIAL: LoginFormState = { status: "idle" };

/** The owner password form (FR1.1, FR1.3). */
export function LoginForm({ next }: { next: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(loginAction, INITIAL);

  return (
    <div className="w-full max-w-sm">
      <div className="mb-4 flex justify-end">
        <LangSwitch />
      </div>
      <form action={action} className="relative overflow-hidden rounded-3xl bg-paper p-7 shadow-card" data-testid="login-form">
        <div className="pointer-events-none absolute -right-6 -top-8 h-32 w-32 rounded-full bg-amber/25 blur-2xl" aria-hidden="true" />
        <div className="flex justify-center">
          <Character age={8} look={DEFAULT_LOOK} height={110} label="" />
        </div>
        <h1 className="mt-2 text-center font-display text-3xl font-black text-ink">{t("login.title")}</h1>
        <p className="mt-1 text-center text-sm text-ink-soft">{t("login.subtitle")}</p>
        <input type="hidden" name="next" value={next} />
        <label htmlFor="password" className="mt-6 block text-sm font-bold text-ink">
          {t("login.password")}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          autoFocus
          maxLength={200}
          className="mt-1 w-full rounded-xl border-2 border-sand bg-white px-3 py-2.5 text-ink outline-none focus:border-teal"
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "login-error" : undefined}
          data-testid="login-password"
        />
        {state.status === "error" ? (
          <p id="login-error" role="alert" className="mt-2 text-sm font-semibold text-coral-dark" data-testid="login-error">
            {t(state.messageKey, state.vars)}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="mt-5 w-full rounded-full bg-coral py-3 font-bold text-white shadow-soft transition hover:bg-coral-dark disabled:opacity-60"
          data-testid="login-submit"
        >
          {pending ? t("login.submitting") : t("login.submit")}
        </button>
      </form>
    </div>
  );
}
