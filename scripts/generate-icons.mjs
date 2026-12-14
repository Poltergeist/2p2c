// Renders the home-screen icons (PNG) from SVG with Playwright's Chromium.
// Run after changing the artwork: `node scripts/generate-icons.mjs`. The PNGs are committed.
import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const SURFACE = "#fcfcf9"; // --color-surface (light)
const P = "#d73431"; // --color-block-p (light)
const C = "#e38f00"; // --color-block-c (light)

/** Four blocks (2P over 2C), as in favicon.svg, filling `inner` of a 512 square. */
const svg = (inner) => {
  const offset = (512 - inner) / 2;
  const gap = inner * (2 / 28);
  const cell = (inner - gap) / 2;
  const r = cell * (3 / 13);
  const block = (x, y, fill) =>
    `<rect x="${offset + x}" y="${offset + y}" width="${cell}" height="${cell}" rx="${r}" fill="${fill}"/>`;
  const far = cell + gap;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" fill="${SURFACE}"/>
${block(0, 0, P)}${block(far, 0, P)}${block(0, far, C)}${block(far, far, C)}
</svg>`;
};

const icons = [
  // `any`: blocks fill most of the square.
  { file: "icon-192.png", size: 192, inner: 384 },
  { file: "icon-512.png", size: 512, inner: 384 },
  // Maskable: blocks inside the 80 % safe circle.
  { file: "icon-maskable-512.png", size: 512, inner: 280 },
  // iOS rounds the corners itself; no transparency.
  { file: "apple-touch-icon.png", size: 180, inner: 340 },
];

const browser = await chromium.launch();
for (const { file, size, inner } of icons) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
  });
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(inner)}`,
  );
  await writeFile(
    new URL(`../public/${file}`, import.meta.url),
    await page.screenshot({ type: "png" }),
  );
  await page.close();
  console.log(`public/${file}`);
}
await browser.close();
