import type { ReactNode } from "react";
import { Nav } from "@/components/ui/Nav";
import { loadProfile } from "@/lib/data";
import { signOutAction } from "./actions";

/** Everything behind the sign-in check (FR1.2): navigation plus the page. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const profile = await loadProfile();
  return (
    <>
      <Nav displayName={profile.displayName} signOutAction={signOutAction} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6">{children}</main>
    </>
  );
}
