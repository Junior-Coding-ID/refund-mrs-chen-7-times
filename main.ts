// SPDX-License-Identifier: MIT
// refund-mrs-chen-7-times — entrypoint for make.fun's
// "The Apology After the Wrong Fix" bounty (program/v1, node22).
//
// The program reads the one-line apology from entry.txt next to this
// file and reproduces it byte-for-byte at /output/entry.txt (or at
// $MAKEFUN_OUTPUT_DIR/entry.txt when that variable is set), so the
// sealed gate scorer sees exactly the text this repo ships.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve the entry text relative to this file, never relative to
// the process working directory: the grader runs from "/" with a
// read-only copy of the repo, so a bare relative path would fail.
const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.txt");
const sourceBytes = readFileSync(sourcePath);
// Decode strictly: the gate demands valid UTF-8, and Node's plain
// "utf8" read would silently replace a bad byte instead of failing,
// so a corrupt entry.txt could slip a different text to the judge.
const text = new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes);

// The sealed gate only judges UTF-8 text of 1 to 200 characters
// that is not only white space: refuse early if the shipped text
// ever drifts outside that window.
const codePoints = [...text].length;
if (codePoints < 1 || codePoints > 200 || text.trim().length === 0) {
  throw new Error(`entry text fails the 1-200 character gate (${codePoints} characters)`);
}

// The output directory is chosen by the harness when it sets
// MAKEFUN_OUTPUT_DIR; otherwise the sandbox default /output applies.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const targetPath = join(outDir, "entry.txt");
writeFileSync(targetPath, text, "utf8");

// Read the written file back and demand byte identity: a single
// changed byte would hand the judge a different apology. Compare
// raw bytes, not decoded strings, so no encoding drift can hide.
const writtenBytes = readFileSync(targetPath);
if (!sourceBytes.equals(writtenBytes)) {
  throw new Error("output differs from entry.txt — refusing to continue");
}

console.log(`wrote ${codePoints} characters (${sourceBytes.length} bytes) to ${targetPath}`);
