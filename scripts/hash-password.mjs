#!/usr/bin/env node
/**
 * Prints the two secrets the site needs (NFR7):
 *   - OWNER_PASSWORD_HASH: a bcrypt hash of the password you type
 *   - SESSION_SECRET: a fresh random value for signing the session cookie
 *
 * Usage: npm run hash-password
 * Nothing is written to disk; copy the lines into .env.local (git-ignored)
 * or into the Vercel project's environment variables.
 */
import { randomBytes } from "node:crypto";
import { stdin, stdout, exit } from "node:process";
import readline from "node:readline";
import bcrypt from "bcryptjs";

const MIN_LENGTH = 10;
const MAX_LENGTH = 72; // bcrypt only uses the first 72 bytes

/** Reads a line without echoing it to the terminal. */
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const rl = readline.createInterface({ input: stdin, output: stdout, terminal: true });
    const write = rl._writeToOutput?.bind(rl);
    rl._writeToOutput = (text) => {
      if (text.includes(question)) write?.(text);
      else write?.("*");
    };
    rl.question(question, (answer) => {
      rl.close();
      stdout.write("\n");
      resolve(answer);
    });
    rl.on("error", reject);
  });
}

async function main() {
  if (!stdin.isTTY) {
    console.error("Run this in an interactive terminal: npm run hash-password");
    exit(1);
  }
  const password = await askHidden("Owner password: ");
  if (password.length < MIN_LENGTH) {
    console.error(`Please use at least ${MIN_LENGTH} characters.`);
    exit(1);
  }
  if (Buffer.byteLength(password, "utf8") > MAX_LENGTH) {
    console.error(`Please use at most ${MAX_LENGTH} bytes (bcrypt ignores anything longer).`);
    exit(1);
  }
  const again = await askHidden("Type it again: ");
  if (again !== password) {
    console.error("The two passwords do not match.");
    exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  const secret = randomBytes(48).toString("base64url");

  console.log("\nFor Vercel (Project Settings → Environment Variables), use these values as they are:");
  console.log(`  OWNER_PASSWORD_HASH = ${hash}`);
  console.log(`  SESSION_SECRET      = ${secret}`);
  console.log("\nFor .env.local on this computer (the $ signs are escaped for Next.js):");
  console.log(`OWNER_PASSWORD_HASH=${hash.replaceAll("$", "\\$")}`);
  console.log(`SESSION_SECRET=${secret}`);
}

main().catch((error) => {
  console.error("Could not create the hash:", error);
  exit(1);
});
