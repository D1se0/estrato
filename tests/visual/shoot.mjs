// Capturas deterministas de la escena. Uso:
//   node tests/visual/shoot.mjs <url-base> <carpeta-salida> [nombre:query:ancho:alto:azimut:polar:distancia:ambiente ...]
// Usa el Chromium del sistema (o CHROMIUM_PATH). Sin GPU real renderiza por software: válido para
// revisar imagen, no para medir fps.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [base = "http://localhost:5173", out = "docs/captures/tmp", ...specs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const shots = specs.length
  ? specs.map((s) => {
      const [name, query, w, h, az, po, di, amb] = s.split(":");
      return { name, query: query || "", w: +w || 1440, h: +h || 900, pose: az ? { azimuth: +az, polar: +po, distance: +di } : null, amb: amb || "clara" };
    })
  : [{ name: "home", query: "", w: 1440, h: 900, pose: null, amb: "clara" }];

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const errors = [];
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${s.name}: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${s.name}: ${e.message}`));
  await page.goto(`${base}/?lab${s.query ? "&" + s.query : ""}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 120000 });
  await page.evaluate(({ pose, amb }) => {
    window.__lab.freeze();
    window.__lab.setAmbient(amb);
    if (pose) window.__lab.setCamera(pose);
  }, s);
  await page.waitForTimeout(2500);
  const file = join(out, `${s.name}.png`);
  await page.screenshot({ path: file });
  const stats = await page.evaluate(() => window.__lab.stats());
  console.log(file, JSON.stringify(stats));
  await page.close();
}
await browser.close();
if (errors.length) { console.log("ERRORES DE CONSOLA:\n" + errors.join("\n")); process.exitCode = 1; }
