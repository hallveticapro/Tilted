import { accessSync, constants, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (path) => readFileSync(join(root, path), "utf8");
const assertIncludes = (content, value, source) => {
  if (!content.includes(value)) {
    throw new Error(`${source} is missing ${value}`);
  }
};
const assertMatches = (content, pattern, source) => {
  if (!pattern.test(content)) {
    throw new Error(`${source} does not match ${pattern}`);
  }
};
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const securityHeaders = JSON.parse(read("config/security-headers.json"));

function assertHeaderValues(source, content, strategy) {
  for (const [header, value] of Object.entries(securityHeaders)) {
    if (strategy === "nginx") {
      assertMatches(
        content,
        new RegExp(`add_header\\s+${escapeRegExp(header)}\\s+"${escapeRegExp(value)}"\\s+always;`),
        source,
      );
    } else if (strategy === "headers") {
      assertIncludes(content, `${header}: ${value}`, source);
    } else if (strategy === "vercel") {
      assertIncludes(content, `"key": "${header}", "value": "${value}"`, source);
    }
  }
}

const index = read("dist/index.html");
const serviceWorker = read("dist/sw.js");
const nginx = read("deploy/nginx.conf");
const staticHeaders = read("dist/_headers");
const vercel = read("vercel.json");

assertHeaderValues("deploy/nginx.conf", nginx, "nginx");
assertHeaderValues("dist/_headers", staticHeaders, "headers");
assertHeaderValues("vercel.json", vercel, "vercel");

assertIncludes(nginx, "location = /healthz", "deploy/nginx.conf");
assertMatches(serviceWorker, /const CACHE_NAME = CACHE_PREFIX \+ "[a-f0-9]{12}"/, "dist/sw.js");
const assets = JSON.parse(serviceWorker.match(/const SHELL_ASSETS = (\[.*\]);/)?.[1] ?? "[]");
for (const file of ["index.html", "site.webmanifest", "favicon.svg",
  ...readdirSync(join(root, "dist/assets/build")).map((file) => `assets/build/${file}`),
]) {
  if (!assets.includes(file)) throw new Error(`Offline app shell is missing ${file}.`);
}
for (const asset of assets) accessSync(join(root, "dist", asset), constants.R_OK);
for (const href of ["favicon.svg", "favicon.ico", "favicon-96x96.png", "apple-touch-icon.png"]) {
  assertIncludes(index, `href="./${href}"`, "dist/index.html");
}
function assertPng(file, width, height = width) {
  const png = readFileSync(join(root, "dist", file));
  if (png.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
      png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
    throw new Error(`${file} must be a ${width}×${height} PNG.`);
  }
}

assertPng("favicon-96x96.png", 96);
assertPng("apple-touch-icon.png", 180);
assertPng("assets/tilted-cover.png", 1200, 628);
const manifest = JSON.parse(read("dist/site.webmanifest"));
for (const size of [192, 512]) {
  const icon = manifest.icons.find((item) => item.sizes === `${size}x${size}` && item.purpose.includes("maskable"));
  if (!icon || !assets.includes(icon.src.replace(/^\.\//, ""))) {
    throw new Error(`A maskable ${size}px icon must be available offline.`);
  }
  assertPng(icon.src, size);
}
const ico = readFileSync(join(root, "dist/favicon.ico"));
const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i]);
if (ico.readUInt16LE(2) !== 1 || ![16, 32, 48].every((size) => sizes.includes(size))) {
  throw new Error("favicon.ico must include 16px, 32px and 48px icons.");
}

assertIncludes(serviceWorker, 'type === "SKIP_WAITING"', "dist/sw.js");
assertIncludes(index, 'property="og:image"', "dist/index.html");
assertIncludes(index, 'name="twitter:card"', "dist/index.html");
assertIncludes(index, 'property="og:url" content="https://', "dist/index.html");
const revalidate = "no-store, no-cache, max-age=0, must-revalidate";
const immutable = "public, max-age=31536000, immutable";
const vercelHeaders = JSON.parse(vercel).headers;
for (const path of ["/", "/sw.js", "/index.html", "/assets/build/*"]) {
  const value = path.endsWith("*") ? immutable : revalidate;
  assertIncludes(staticHeaders, `\n${path}\n  Cache-Control: ${value}`, "dist/_headers");
  const rule = vercelHeaders.find(({ source }) => source === path.replace("*", "(.*)"));
  if (rule?.headers.find(({ key }) => key === "Cache-Control")?.value !== value) {
    throw new Error(`vercel.json has an incorrect cache policy for ${path}.`);
  }
}
assertIncludes(nginx, `default "${revalidate}";`, "deploy/nginx.conf");
assertIncludes(nginx, `/assets/build/ "${immutable}";`, "deploy/nginx.conf");
assertIncludes(nginx, "add_header Cache-Control $tilted_cache_control always;", "deploy/nginx.conf");

if (index.includes("__TILTED_")) {
  throw new Error("dist/index.html still contains an unresolved social metadata placeholder");
}
if (index.includes("https://github.com/hallveticapro/Tilted")) {
  throw new Error("dist/index.html still points social metadata at the GitHub fallback URL");
}
if (serviceWorker.includes("__CACHE_VERSION__")) {
  throw new Error("dist/sw.js still contains an unresolved cache placeholder");
}

accessSync(join(root, "deploy/40-runtime-metadata.sh"), constants.X_OK);
console.log("Static bundle verification passed.");
