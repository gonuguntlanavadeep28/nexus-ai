// Decode base64-encoded public assets at build time.
// Binary originals (hero .webp, PWA icons/splash .png) are stored as chunked
// "<name>.b64.partNN" text so the repository can be published through
// text-only tooling with size limits; this regenerates them byte-identically.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const partsByTarget = new Map();
for (const path of walk(publicDir)) {
  const match = path.match(/^(.*)\.b64\.part\d+$/);
  if (!match) continue;
  const list = partsByTarget.get(match[1]) ?? [];
  list.push(path);
  partsByTarget.set(match[1], list);
}

for (const [target, parts] of [...partsByTarget.entries()].sort()) {
  const b64 = parts
    .sort()
    .map((p) => readFileSync(p, "utf8"))
    .join("");
  const data = Buffer.from(b64.replace(/\s/g, ""), "base64");
  writeFileSync(target, data);
  console.log(`decoded ${target.slice(publicDir.length + 1)} (${data.length} bytes)`);
}
