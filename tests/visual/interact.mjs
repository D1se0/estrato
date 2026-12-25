// Prueba de interacción con eventos reales de ratón y teclado (no con el laboratorio). Uso:
//   node tests/visual/interact.mjs [url-base]
// Las coordenadas suponen la vista inicial a 1200×800 (la pantalla de la tapa queda en 560,300).
import { launch, browserName, knownNoise } from "../e2e/browser.mjs";
const base = process.argv[2] ?? "http://localhost:5173";
const fails = [];
const expect = (label, got, want) => {
  const ok = Object.entries(want).every(([k, v]) => got[k] === v);
  console.log(`${ok ? "✓" : "✗"} ${label}`, ok ? "" : `→ ${JSON.stringify(got)}`);
  if (!ok) fails.push(label);
};
const browser = await launch();
console.log(`Navegador: ${browserName}`);
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error" && !knownNoise(m.text())) errors.push(m.text().slice(0, 300)); });
await page.goto(`${base}/?lab`, { waitUntil: "load" });
await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 180000 });
await page.evaluate(() => window.__lab.freeze());
const st = () => page.evaluate(() => window.__lab.state());
const wait = (ms = 3500) => page.waitForTimeout(ms);
// Pantalla de la tapa, en la vista inicial (1200×800).
await page.mouse.move(560, 300); await wait(); expect("pasar sobre la pantalla la nombra", await st(), { hovered: "display", selected: null });
await page.mouse.click(560, 300); await wait(); expect("clic: conjunto de pantalla", await st(), { selected: "display" });
// Con el panel abierto la pieza se encuadra en el hueco libre: se pulsa donde esté ahora el cristal.
// Se espera a que el encuadre se asiente: el punto no se mueve medio píxel en 400 ms.
const glassAt = async () => {
  let prev = null;
  for (let i = 0; i < 40; i++) {
    const g = await page.evaluate(() => window.__lab.screenOf("display.glass"));
    if (prev && Math.hypot(g.x - prev.x, g.y - prev.y) < 0.5) return g;
    prev = g;
    await page.waitForTimeout(400);
  }
  return prev;
};
{ const g = await glassAt(); await page.mouse.click(g.x, g.y); } await wait(); expect("segundo clic baja un nivel", await st(), { selected: "display.glass" });
await page.keyboard.press("Escape"); await wait(); expect("Esc sube un nivel", await st(), { selected: "display" });
await page.keyboard.press("Escape"); await wait(); expect("Esc deselecciona", await st(), { selected: null });
{ const g = await glassAt(); await page.mouse.dblclick(g.x, g.y); } await wait(); expect("doble clic aísla", await st(), { selected: "display", isolated: true });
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
// Taller: teclado y botones reales. Con movimiento reducido los pasos son inmediatos.
await page.keyboard.press("t"); await wait(1500); expect("tecla T abre el taller montado", await st(), { workshop: true, step: 0, explode: 0, drawn: 0 });
await page.keyboard.press("ArrowRight"); await wait(1500); expect("→ hace el paso 1", await st(), { step: 1, stepDrawn: 1 });
await page.getByRole("button", { name: /^Siguiente/ }).click(); await wait(1500); expect("botón Siguiente: paso 2", await st(), { step: 2, stepDrawn: 2 });
await page.getByRole("button", { name: /Ir al paso 13/ }).click(); await wait(1500); expect("barra de progreso: salto al 13", await st(), { step: 13, stepDrawn: 13 });
await page.getByRole("button", { name: "Montaje", exact: true }).click(); await wait(800);
await page.keyboard.press("ArrowRight"); await wait(1500); expect("montaje: → deshace el 13", await st(), { step: 12, stepDrawn: 12 });
await page.getByRole("button", { name: /^Anterior/ }).click(); await wait(1500); expect("montaje: Anterior rehace el 13", await st(), { step: 13 });
await page.getByRole("button", { name: /Ir al paso 3$|Ir al paso 3:/ }).click(); await wait(1500);
await page.getByRole("button", { name: /Reproducir/ }).click(); await wait(5200);
const played = await st();
expect("reproducir avanza solo (montaje: hacia el 0)", { ok: played.step < 3 }, { ok: true });
await page.keyboard.press("Escape"); await wait(1500); expect("Esc sale del taller y vuelve a montado", await st(), { workshop: false, stepDrawn: 0 });
// Flujos.
await page.keyboard.press("f"); await wait(1500); { const f = await st(); expect("tecla F enciende datos en rayos X", { mode: f.mode, datos: f.flows.includes("datos") }, { mode: "rayosx", datos: true }); }
await page.keyboard.press("e"); await wait(1500); { const f = await st(); expect("despiezar apaga los flujos", { explode: f.explode, n: f.flows.length }, { explode: 1, n: 0 }); }
await page.keyboard.press("Escape"); await wait(1500);
await page.keyboard.press("e"); await wait(1500);
// Buscador: «/» abre, sinónimo, Intro vuela a la pieza.
await page.keyboard.press("/"); await wait(800);
await page.keyboard.type("disco duro", { delay: 40 }); await wait(1500);
const opts = await page.getByRole("option").allTextContents();
expect("buscador: «disco duro» propone el SSD primero", { first: (opts[0] ?? "").startsWith("Unidad SSD") }, { first: true });
await page.keyboard.press("Enter"); await wait(); expect("buscador: Intro selecciona el SSD", await st(), { selected: "ssd" });
// URL compartible: la selección queda en la dirección.
await wait(1200);
expect("URL guarda la pieza", { ok: (await page.evaluate(() => location.search)).includes("pieza=ssd") }, { ok: true });
// Nivel de lectura: grupo de radio.
await page.getByRole("radio", { name: "Técnico" }).first().click(); await wait(800); expect("nivel técnico", await st(), { level: "tecnico" });
await page.keyboard.press("ArrowLeft"); await wait(800); expect("flecha cambia de nivel", await st(), { level: "intermedio" });
// Idioma.
await page.getByRole("button", { name: /^EN,/ }).click(); await wait(2500);
expect("cambio a inglés", { lang: await page.evaluate(() => document.documentElement.lang), h: await page.locator("#part-title").textContent() }, { lang: "en", h: "SSD" });
await page.getByRole("button", { name: /^ES,/ }).click(); await wait(2000);
expect("vuelta al español", { lang: await page.evaluate(() => document.documentElement.lang) }, { lang: "es" });
await page.keyboard.press("Escape"); await wait(1500);
// Filtros: carril de sistemas y cajón con árbol de piezas.
await page.getByRole("button", { name: "Memoria", exact: true }).click(); await wait(1500); expect("filtro por sistema", await st(), { filter: "memoria" });
await page.getByRole("button", { name: "Piezas y filtros" }).click(); await wait(1500);
const tree = await page.locator(".tree__item").count();
expect("el cajón muestra solo la RAM", { tree }, { tree: 1 });
await page.getByRole("button", { name: "Quitar filtros" }).click(); await wait(1200); expect("quitar filtros", await st(), { filter: "" });
await page.locator(".tree__item").first().focus(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await wait();
{ const s2 = await st(); expect("árbol: flechas e Intro eligen pieza", { ok: s2.selected !== null }, { ok: true }); }
// Por debajo de 1280 px el panel de la pieza retira el carril y su cajón (no caben los tres).
{
  const w = page.viewportSize().width;
  const drawer = await page.getByRole("button", { name: "Cerrar piezas y filtros" }).count();
  expect("con panel abierto, el cajón solo queda si cabe", { drawer: drawer > 0 }, { drawer: w >= 1280 });
  if (drawer) { await page.getByRole("button", { name: "Cerrar piezas y filtros" }).click(); await wait(800); }
}
await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await wait(1500);
// Retos.
await page.getByRole("button", { name: /^Aprender/ }).click(); await wait(800);
await page.getByRole("button", { name: "Encuentra la pieza que…" }).click(); await wait(1500);
expect("reto abierto", await st(), { challenge: "find:pending" });
await page.keyboard.press("/"); await page.keyboard.type("disco", { delay: 40 }); await page.keyboard.press("Enter"); await wait();
expect("reto: la respuesta correcta se reconoce", await st(), { challenge: "find:ok" });
await page.getByRole("button", { name: /^Aprender/ }).click(); await wait(800);
await page.getByRole("button", { name: "Ordena el desmontaje" }).click(); await wait(1500);
// Ordena con los botones: inserción, cada paso sube hasta su sitio.
for (let guard = 0; guard < 60; guard++) {
  const nums = await page.locator(".order__item").evaluateAll((els) => els.map((e) => e.querySelector("[id^=order-]").id.split("-")[1] | 0));
  const i = nums.findIndex((n, k) => k > 0 && n < nums[k - 1]);
  if (i < 0) break;
  await page.locator(`#order-${nums[i]}-up`).click(); await wait(300);
}
await page.getByRole("button", { name: "Comprobar" }).click(); await wait(800);
expect("reto de orden resuelto", { ok: (await page.locator(".verdict").textContent())?.startsWith("Orden correcto") }, { ok: true });
await page.keyboard.press("Escape"); await wait(800); expect("Esc cierra el reto", await st(), { challenge: null });
// Ayuda.
await page.keyboard.press("?"); await wait(800);
expect("? abre la ayuda", { open: await page.evaluate(() => !!document.querySelector("dialog[open]")) }, { open: true });
await page.keyboard.press("Escape"); await wait(800);
expect("Esc cierra la ayuda", { open: await page.evaluate(() => !!document.querySelector("dialog[open]")) }, { open: false });
// Enlace compartido: al cargar, la URL manda.
await page.goto(`${base}/?lab&pieza=ram&modo=rayosx&lang=en`, { waitUntil: "load" });
await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 180000 });
await wait(4000);
expect("URL compartida: pieza, modo e idioma", await st(), { selected: "ram", mode: "rayosx", locale: "en" });
if (errors.length) fails.push("consola: " + errors.join(" | "));
await browser.close();
console.log(fails.length ? `FALLAN ${fails.length}: ${fails.join("; ")}` : "Todo correcto, sin errores de consola");
process.exitCode = fails.length ? 1 : 0;
