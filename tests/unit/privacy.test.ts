import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

/** True when git would ignore the path (exit code 0 from `git check-ignore`). */
function isIgnored(path: string): boolean {
  try {
    execFileSync("git", ["check-ignore", "--quiet", "--no-index", path], { cwd: process.cwd(), stdio: "ignore" });
    return true;
  } catch (error) {
    const status = (error as { status?: number }).status;
    if (status === 1) return false;
    throw new Error(`git check-ignore failed for ${path}: ${String(error)}`);
  }
}

describe("nothing private is committed (NFR1, NFR7)", () => {
  it("ignores local photo uploads and the local database", () => {
    expect(isIgnored(".data/uploads/x.jpg")).toBe(true);
    expect(isIgnored(".data/uploads/photos/abc/def-display.webp")).toBe(true);
    expect(isIgnored(".data/pglite/PG_VERSION")).toBe(true);
  });

  it("ignores local secret files but keeps the example", () => {
    expect(isIgnored(".env.local")).toBe(true);
    expect(isIgnored(".env")).toBe(true);
    expect(isIgnored(".env.example")).toBe(false);
  });

  it("does not ignore the source code", () => {
    expect(isIgnored("src/lib/db/schema.ts")).toBe(false);
  });
});
