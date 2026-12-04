// main.ts — News-30 v5 entrypoint for news-image-20261203.
//
// The entry is a finished broadsheet image (entry.png, 1024x1024) that
// ships in this repository. This program copies it into the output
// directory the grader provides. It runs twice with no network and must
// write identical bytes both times, so it performs no rendering and no
// clock or random work: one verified file copy, nothing else.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const SOURCE = join(HERE, "entry.png");
const TARGET = join(OUT_DIR, "entry.png");
const MAX_BYTES = 1048576; // 1 MiB, the competition's entry cap
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fail(message: string): never {
  throw new Error(`news-30 v5: ${message}`);
}

// Read the shipped image once and validate it before copying, so a
// truncated or wrong-format file fails loudly instead of scoring 0.
const bytes = readFileSync(SOURCE);
if (bytes.length === 0) fail("entry.png is empty");
if (bytes.length > MAX_BYTES) {
  fail(`entry.png is ${bytes.length} bytes, over the ${MAX_BYTES} cap`);
}
for (let i = 0; i < PNG_SIGNATURE.length; i++) {
  if (bytes[i] !== PNG_SIGNATURE[i]) {
    fail(`entry.png byte ${i} is not part of a PNG signature`);
  }
}

// The IHDR chunk follows the signature: width and height are big-endian
// uint32 at bytes 16-19 and 20-23. The competition caps entries at
// 1024x1024, so verify the shipped image is exactly that size.
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  fail(`entry.png is ${width}x${height}, expected 1024x1024`);
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SOURCE, TARGET);

// Verify the copy landed intact: re-read the target and compare its
// length and a rolling checksum against the source bytes. A partial
// write would otherwise ship a corrupt image that scores 0 silently.
function checksum(buf: Buffer): number {
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    sum = (sum * 31 + buf[i]) >>> 0;
  }
  return sum;
}
const written = readFileSync(TARGET);
if (written.length !== bytes.length || checksum(written) !== checksum(bytes)) {
  fail("copied entry.png does not match the shipped source");
}
