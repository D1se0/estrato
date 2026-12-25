// Capturas de la entrada (brief §7.1). Con ?intro=pausa la entrada queda preparada sin arrancar y
// __lab.introStage(n) fija cada momento: 0 nube, 1 sólido con la tapa cerrada, 2 tapa abierta, 3 pantalla
// encendida. Al final se salta con Esc y se comprueba el estado.
// Uso: node tests/visual/intro.mjs http://localhost:4173 docs/captures/f7 [ancho] [alto] [ambiente]
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const [base = "http://localhost:4173", out = "docs/captures/f7", w = "1440", h = "900", amb = "clara"] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const tag = `${w}x${h}${amb === "clara" ? "" : "-" + amb}`;
await page.goto(`${base}/?lab&intro=pausa`, { waitUntil: "load" });
await page.screenshot({ path: `${out}/entrada-${tag}-carga.png` });
await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 240000 });
if (amb !== "clara") await page.evaluate((a) => window.__lab.setAmbient(a), amb);
for (const n of [0, 1, 2, 3]) {
  await page.evaluate((k) => window.__lab.introStage(k), n);
  await page.waitForTimeout(n === 0 ? 9000 : 5000);
  await page.screenshot({ path: `${out}/entrada-${tag}-${n}.png` });
  console.log(`${out}/entrada-${tag}-${n}.png`, JSON.stringify(await page.evaluate(() => window.__lab.stats?.() ?? null)));
}
await page.keyboard.press("Escape");
await page.waitForFunction(() => window.__lab.state().intro === "done", null, { timeout: 30000 });
const st = await page.evaluate(() => ({ ...window.__lab.state(), session: sessionStorage.getItem("estrato.intro") }));
console.log(`salto: intro=${st.intro} modo=${st.mode} tapa=${st.lid} sesión=${st.session}`);
await page.waitForTimeout(3000);
await page.screenshot({ path: `${out}/entrada-${tag}-fin.png` });
console.log(errors.length ? `Errores:\n${errors.join("\n")}` : "Sin errores de consola");
await browser.close();
