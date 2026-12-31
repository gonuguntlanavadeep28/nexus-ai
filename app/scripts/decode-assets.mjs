// Decode base64-encoded public assets at build time.
// The .webp originals are stored as chunked .webp.b64.partNN text so the
// repository can be published through text-only tooling with size limits;
// this regenerates them byte-identically.
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
for (const name of ["hero-campus-dusk.webp", "chrome-knot-alpha.webp"]) {
  const parts = readdirSync(publicDir)
    .filter((f) => f.startsWith(`${name}.b64.part`))
    .sort();
  let b64 = "";
  if (parts.length) {
    b64 = parts.map((p) => readFileSync(join(publicDir, p), "utf8")).join("");
  } else if (existsSync(join(publicDir, `${name}.b64`))) {
    b64 = readFileSync(join(publicDir, `${name}.b64`), "utf8");
  } else {
    continue;
  }
  const data = Buffer.from(b64.replace(/\s/g, ""), "base64");
  writeFileSync(join(publicDir, name), data);
  console.log(`decoded ${name} (${data.length} bytes)`);
}
