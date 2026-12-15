import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const output = (name) => new URL(`../public/${name}`, import.meta.url);

function iconBundle(frames) {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  for (const [index, { size, data }] of frames.entries()) {
    const at = 6 + 16 * index;
    header[at] = header[at + 1] = size;
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  }
  return Buffer.concat([header, ...frames.map(({ data }) => data)]);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 628 }, reducedMotion: "reduce" });
  await page.goto(new URL("cover.html", import.meta.url).href);
  await page.evaluate(() => globalThis.document.fonts.ready);
  await writeFile(output("assets/tilted-cover.png"), await page.screenshot());

  async function icon(size, scale = 1) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>
      html, body { margin: 0; height: 100%; background: ${scale < 1 ? "#ffcf45" : "transparent"}; }
      body { display: grid; place-items: center; }
      img { width: ${scale * 100}vw; }
      </style><img src="${output("favicon.svg").href}" alt="">`);
    await page.locator("img").evaluate((img) => img.decode());
    return page.screenshot({ omitBackground: true });
  }

  const frames = [];
  for (const size of [48, 32, 16]) frames.push({ size, data: await icon(size) });
  await writeFile(output("favicon.ico"), iconBundle(frames));
  await writeFile(output("favicon-96x96.png"), await icon(96));
  await writeFile(output("apple-touch-icon.png"), await icon(180, 0.96));
  for (const size of [192, 512]) {
    await writeFile(output(`web-app-manifest-${size}x${size}.png`), await icon(size, 0.84));
  }
  const legacyMark = await icon(192);
  for (const name of ["favicon", "hero-mark"]) await writeFile(output(`assets/tilted-${name}.png`), legacyMark);
  await writeFile(output("assets/tilted-logo.png"), await icon(384));
} finally {
  await browser.close();
}
