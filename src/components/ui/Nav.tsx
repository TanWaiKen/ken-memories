"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MessageKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "./I18nProvider";
import { LangSwitch } from "./LangSwitch";

const LINKS: Array<{ href: string; key: MessageKey; icon: string }> = [
  { href: "/play", key: "nav.story", icon: "▶" },
  { href: "/timeline", key: "nav.timeline", icon: "◷" },
  { href: "/places", key: "nav.places", icon: "⌖" },
  { href: "/people", key: "nav.people", icon: "☺" },
  { href: "/studio", key: "nav.studio", icon: "✎" },
];

/** Site navigation with the language switch and sign-out on every page (FR7.1, FR1.4, NFR2). */
export function Nav({ displayName, signOutAction }: { displayName: string; signOutAction: () => Promise<void> }) {
  const { t } = useI18n();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-sand/80 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-black text-ink" data-testid="nav-home">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-coral text-white shadow-soft" aria-hidden="true">
            ✿
          </span>
          <span className="max-w-[40vw] truncate">{displayName}</span>
        </Link>
        <div className="ml-auto flex items-center gap-2 sm:order-3">
          <LangSwitch />
          <form action={signOutAction}>
            <button type="submit" className="rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-sand hover:text-ink" data-testid="nav-sign-out">
              {t("nav.signOut")}
            </button>
          </form>
        </div>
        <nav aria-label={t("nav.menu")} className="order-last w-full sm:order-2 sm:w-auto">
          <ul className="klm-no-scrollbar flex gap-1 overflow-x-auto">
            {LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    data-testid={`nav-${link.href.slice(1)}`}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${
                      active ? "bg-ink text-cream" : "text-ink-soft hover:bg-sand hover:text-ink"
                    }`}
                  >
                    <span aria-hidden="true">{link.icon}</span>
                    {t(link.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
