import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The one-line entry, exactly as picked. Do not edit the wording.
const ENTRY_TEXT: string =
  "Sorry I'm late — I followed a man who looked like he knew where he was going. He was lost too, just with better posture.";

// Competition gate: entry.txt must be UTF-8, 1-200 characters,
// and not whitespace-only.
const MIN_CHARS: number = 1;
const MAX_CHARS: number = 200;
const DEFAULT_OUTPUT_DIR: string = "/output";

/**
 * Validate the entry against the gate.
 * Length is counted in Unicode code points ([...text].length),
 * so characters outside the BMP count as one, matching how a
 * reader counts characters rather than UTF-16 code units.
 */
function validateEntry(text: string): void {
  const charCount: number = [...text].length;
  if (charCount < MIN_CHARS) {
    throw new Error(`Entry is empty: ${charCount} characters, need at least ${MIN_CHARS}.`);
  }
  if (text.trim().length === 0) {
    throw new Error("Entry is whitespace-only, which the gate rejects.");
  }
  if (charCount > MAX_CHARS) {
    throw new Error(`Entry is too long: ${charCount} characters, limit is ${MAX_CHARS}.`);
  }
}

/**
 * Resolve where entry.txt goes: MAKEFUN_OUTPUT_DIR when the
 * grader sets it, otherwise the default /output directory.
 */
function resolveOutputDir(): string {
  const fromEnv: string | undefined = process.env.MAKEFUN_OUTPUT_DIR;
  return fromEnv !== undefined && fromEnv.length > 0 ? fromEnv : DEFAULT_OUTPUT_DIR;
}

function main(): void {
  validateEntry(ENTRY_TEXT);

  const outputDir: string = resolveOutputDir();

  // Create the output directory only if it is missing.
  // Never delete it: the grader may have mounted or prepared it.
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  const entryFileName: string = "entry.txt";
  const outputPath: string = join(outputDir, entryFileName);
  writeFileSync(outputPath, ENTRY_TEXT, "utf8");

  // Read the file back and verify it byte-for-byte against the
  // picked text, so a truncated or re-encoded write fails loudly
  // here instead of silently submitting the wrong entry. Then
  // re-run the 1-200 gate on the decoded file contents as a
  // final guard, in case the bytes on disk ever diverge.
  const written: Buffer = readFileSync(outputPath);
  const expected: Buffer = Buffer.from(ENTRY_TEXT, "utf8");
  validateEntry(written.toString("utf8"));
  if (!written.equals(expected)) {
    throw new Error(
      `Read-back mismatch: wrote ${expected.length} bytes, read ${written.length} bytes from ${outputPath}.`,
    );
  }

  const charCount: number = [...ENTRY_TEXT].length;
  console.log(`Wrote ${outputPath} (${charCount} chars, ${expected.length} bytes).`);
}

main();
