const target = new URL(process.argv[2] ?? process.env.TILTED_AUDIT_URL ?? "https://tilted.mrhallsclass.com");
const origin = target.origin;
const failures = [];

async function request(path, method = "GET") {
  const response = await fetch(new URL(path, origin), { method, signal: AbortSignal.timeout(15000) });
  if (!response.ok) failures.push(`${path} returned HTTP ${response.status}`);
  return response;
}

function checkAppHeaders(response, path) {
  for (const name of [
    "content-security-policy", "permissions-policy", "referrer-policy", "x-content-type-options", "x-frame-options",
  ]) {
    if (!response.headers.get(name)) failures.push(`Missing ${name} on ${path}`);
  }

  const control = response.headers.get("cache-control") ?? "";
  const revalidates = /(?:^|,\s*)(no-cache|no-store|must-revalidate|max-age=0)(?:\s|,|$)/i.test(control);
  if (!revalidates || /max-age=(?!0\b)\d+/i.test(control)) {
    failures.push(`${path} should revalidate promptly. Observed Cache-Control ${control || "(missing)"}`);
  }
}

const [root, worker, manifest, health] = await Promise.all([
  request("/"), request("/sw.js", "HEAD"), request("/site.webmanifest", "HEAD"), request("/healthz"),
]);
checkAppHeaders(root, "/");
checkAppHeaders(worker, "/sw.js");
if (!/^(?:application|text)\/javascript\b/i.test(worker.headers.get("content-type") ?? "")) {
  failures.push("The service worker must be served as JavaScript.");
}
if (!/^application\/(?:manifest\+)?json\b/i.test(manifest.headers.get("content-type") ?? "")) {
  failures.push("The app manifest must be served as JSON.");
}
if ((await health.text()).trim() !== "ok") failures.push("/healthz did not return ok.");

if (/preload/i.test(root.headers.get("strict-transport-security") ?? "")) {
  console.warn("Warning: HSTS preload is enabled. Confirm every relevant subdomain is permanently HTTPS-ready.");
}

const html = await root.text();
for (const expected of [`property="og:url" content="${origin}"`, `content="${origin}/assets/tilted-cover.png"`]) {
  if (!html.includes(expected)) failures.push(`Root HTML is missing ${expected}`);
}

if (failures.length > 0) {
  console.error("Production audit failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Production audit passed for ${origin}.`);
}
