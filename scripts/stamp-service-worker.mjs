import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const swPath = join(dist, "sw.js");
const serviceWorker = readFileSync(swPath, "utf8");
const shellFiles = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name).slice(dist.length).replaceAll("\\", "/"))
  .filter((file) => /\.(?:html|js|css|woff2|webmanifest|svg|ico|png|webp)$/.test(file) &&
    file !== "sw.js" && !/^assets\/tilted-(?:cover|favicon|hero-mark|logo)\.png$/.test(file))
  .sort();

const hash = createHash("sha256").update(serviceWorker);
for (const path of shellFiles) {
  hash.update(path);
  hash.update(readFileSync(join(dist, path)));
}
if (!serviceWorker.includes("__CACHE_VERSION__") || !serviceWorker.includes('["__SHELL_ASSETS__"]')) {
  throw new Error("dist/sw.js is missing a build placeholder.");
}
const version = hash.digest("hex").slice(0, 12);
writeFileSync(swPath, serviceWorker
  .replace("__CACHE_VERSION__", version)
  .replace('["__SHELL_ASSETS__"]', JSON.stringify(shellFiles)));
console.log(`Stamped service worker cache ${version} with ${shellFiles.length} files.`);
