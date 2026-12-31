// Decode base64-encoded public assets at build time.
// The .webp originals are stored as .webp.b64 text so the repository can be
// published through text-only tooling; this regenerates them byte-identically.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
for (const name of ["hero-campus-dusk.webp", "chrome-knot-alpha.webp"]) {
  const b64Path = join(publicDir, `${name}.b64`);
  if (!existsSync(b64Path)) continue;
  const data = Buffer.from(readFileSync(b64Path, "utf8").replace(/\s/g, ""), "base64");
  writeFileSync(join(publicDir, name), data);
  console.log(`decoded ${name} (${data.length} bytes)`);
}
