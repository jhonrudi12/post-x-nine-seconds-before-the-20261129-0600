// main.ts — entrypoint for the nine-seconds-before-the-deadline entry.
//
// What this program does, in one sentence: it takes the POST.json that
// names the X post carrying the video and places an exact copy of it in
// the output directory, so the grader can read the post's address from
// a known location.
//
// It does nothing else on purpose: no network, no clock, no files
// outside the two directories below, so two runs always produce the
// same bytes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Where the input lives. The grader points these at the repository
// checkout and at its own output folder; the defaults are the paths
// the harness uses when nothing is set.
const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const POST_FILENAME = "POST.json";

// Read a file as raw bytes. Kept separate so the copy step below can
// hand the untouched bytes straight to the writer.
function loadBytes(path: string): Buffer {
  try {
    return readFileSync(path);
  } catch (cause) {
    throw new Error(`could not read ${path}: ${(cause as Error).message}`);
  }
}

// Check that the bytes are a JSON object naming a post address. The
// copy itself is byte-for-byte, but a malformed POST.json should fail
// loudly here instead of shipping a broken entry downstream.
function checkPostRecord(raw: Buffer, path: string): void {
  let record: unknown;
  try {
    record = JSON.parse(raw.toString("utf8"));
  } catch {
    throw new Error(`${path} is not valid JSON`);
  }
  if (typeof record !== "object" || record === null || Array.isArray(record)) {
    throw new Error(`${path} must hold a JSON object`);
  }
  const url = (record as { url?: unknown }).url;
  if (typeof url !== "string" || url.length === 0) {
    throw new Error(`${path} must have a non-empty string "url" field`);
  }
  if (!url.startsWith("https://")) {
    throw new Error(`${path} "url" must start with https://`);
  }
}

// Make sure the destination folder exists, creating parents as needed.
function prepareOutputFolder(dir: string): void {
  try {
    mkdirSync(dir, { recursive: true });
  } catch (cause) {
    throw new Error(`could not create output directory ${dir}: ${(cause as Error).message}`);
  }
}

// Write the exact input bytes to the destination path.
function placeCopy(raw: Buffer, path: string): void {
  try {
    writeFileSync(path, raw);
  } catch (cause) {
    throw new Error(`could not write ${path}: ${(cause as Error).message}`);
  }
}

function main(): void {
  const sourcePath = join(botDir, POST_FILENAME);
  const destinationPath = join(outputDir, POST_FILENAME);

  const raw = loadBytes(sourcePath);
  checkPostRecord(raw, sourcePath);
  prepareOutputFolder(outputDir);
  placeCopy(raw, destinationPath);

  console.log(`copied ${POST_FILENAME} to ${destinationPath}`);
}

try {
  main();
} catch (err) {
  console.error(`main.ts failed: ${(err as Error).message}`);
  process.exit(1);
}
