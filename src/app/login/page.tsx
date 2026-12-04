import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasValidSession } from "@/lib/auth/guard";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

/** Sign-in page (FR1.1). A visitor who already has a session goes straight to the story. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (await hasValidSession()) redirect("/");
  const { next } = await searchParams;
  const nextPath = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <LoginForm next={nextPath} />
    </main>
  );
}
