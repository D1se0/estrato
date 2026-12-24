// Prueba de interacción con eventos reales de ratón y teclado (no con el laboratorio). Uso:
//   node tests/visual/interact.mjs [url-base]
// Las coordenadas suponen la vista inicial a 1200×800 (la pantalla de la tapa queda en 560,300).
import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://localhost:5173";
const fails = [];
const expect = (label, got, want) => {
  const ok = Object.entries(want).every(([k, v]) => got[k] === v);
  console.log(`${ok ? "✓" : "✗"} ${label}`, ok ? "" : `→ ${JSON.stringify(got)}`);
  if (!ok) fails.push(label);
};
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
await page.goto(`${base}/?lab`, { waitUntil: "load" });
await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 180000 });
await page.evaluate(() => window.__lab.freeze());
const st = () => page.evaluate(() => window.__lab.state());
const wait = (ms = 3500) => page.waitForTimeout(ms);
// Pantalla de la tapa, en la vista inicial (1200×800).
await page.mouse.move(560, 300); await wait(); expect("pasar sobre la pantalla la nombra", await st(), { hovered: "display", selected: null });
await page.mouse.click(560, 300); await wait(); expect("clic: conjunto de pantalla", await st(), { selected: "display" });
await page.mouse.click(560, 300); await wait(); expect("segundo clic baja un nivel", await st(), { selected: "display.glass" });
await page.keyboard.press("Escape"); await wait(); expect("Esc sube un nivel", await st(), { selected: "display" });
await page.keyboard.press("Escape"); await wait(); expect("Esc deselecciona", await st(), { selected: null });
await page.mouse.dblclick(560, 300); await wait(); expect("doble clic aísla", await st(), { selected: "display", isolated: true });
await page.keyboard.press("Escape"); await wait(); expect("Esc quita el aislamiento", await st(), { selected: "display", isolated: false });
await page.keyboard.press("Escape"); await wait();
await page.keyboard.press("2"); await wait(1500); expect("tecla 2: rayos X", await st(), { mode: "rayosx" });
await page.keyboard.press("Escape"); await wait(1500); expect("Esc vuelve a sólido", await st(), { mode: "solido" });
await page.keyboard.press("e"); await wait(); expect("tecla E despieza", await st(), { explode: 1, drawn: 1 });
// Arrastre: no debe seleccionar.
await page.mouse.move(600, 400); await page.mouse.down(); await page.mouse.move(700, 420, { steps: 5 }); await page.mouse.up(); await wait();
expect("arrastrar no selecciona", await st(), { selected: null });
// Regla: teclado.
await page.focus('[role="slider"]'); await page.keyboard.press("Home"); await wait(); expect("regla: Inicio monta", await st(), { explode: 0, drawn: 0 });
await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp"); await wait(); expect("regla: ↑↑ abre al 10 %", await st(), { explode: 0.1 });
// Regla con el puntero: arrastrar hasta arriba abre del todo.
const box = await page.locator('[role="slider"]').boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4); await page.mouse.down();
await page.mouse.move(box.x + box.width / 2, box.y - 10, { steps: 6 }); await page.mouse.up(); await wait();
expect("regla: arrastre hasta arriba", await st(), { explode: 1 });
if (errors.length) fails.push("consola: " + errors.join(" | "));
await browser.close();
console.log(fails.length ? `FALLAN ${fails.length}: ${fails.join("; ")}` : "Todo correcto, sin errores de consola");
process.exitCode = fails.length ? 1 : 0;
