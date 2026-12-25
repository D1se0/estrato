// Pruebas E2E de la fase 7 (brief §13), complementarias de tests/visual/interact.mjs:
// entrada y salto, clics rápidos en mitad de una animación, desmontaje completo en los dos sentidos,
// cambio de ambiente, pérdida del contexto WebGL, axe (WCAG 2.2 AA) y recorrido solo con teclado.
// Uso: [BROWSER=chromium|firefox|webkit] node tests/e2e/e2e.mjs [url-base]
import { createRequire } from "node:module";
import { browserName, knownNoise, launch } from "./browser.mjs";

const require = createRequire(import.meta.url);
const AXE = require.resolve("axe-core/axe.min.js");
const base = process.argv[2] ?? "http://localhost:4173";
const fails = [];
const check = (label, ok, detail = "") => {
  console.log(`${ok ? "✓" : "✗"} ${label}${ok || !detail ? "" : ` → ${detail}`}`);
  if (!ok) fails.push(label);
};

const browser = await launch();
console.log(`Navegador: ${browserName}`);
const errors = [];
// axe se inyecta como script: la CSP del servidor (script-src 'self') lo impediría, con razón.
// Solo esas páginas la saltan; la cabecera en sí la prueba tests/unit/server.test.ts.
async function open(query, viewport = { width: 1280, height: 820 }, bypassCSP = false, touch = false) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, bypassCSP, hasTouch: touch, isMobile: touch && browserName === "chromium" });
  page.on("pageerror", (e) => errors.push(`${query}: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !knownNoise(m.text())) errors.push(`${query}: ${m.text().slice(0, 300)}`);
  });
  await page.goto(`${base}/${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 240000 });
  return page;
}
const st = (page) => page.evaluate(() => window.__lab.state());
/** Espera a que la escena llegue a lo pedido (las animaciones dependen de la velocidad del equipo). */
const settle = (page, fn, arg, timeout = 90000) => page.waitForFunction(fn, arg, { timeout, polling: 250 }).then(() => true, () => false);

// ── 1 · Entrada: se reproduce una vez por sesión y se salta con una tecla ───────────────────────────
{
  const page = await open("?lab&intro=1");
  check("entrada: arranca con la escena lista", ["playing", "done"].includes((await st(page)).intro));
  await page.keyboard.press("Escape");
  const done = await settle(page, () => window.__lab.state().intro === "done");
  const s = await st(page);
  check("entrada: Esc la salta (sólido, tapa abierta)", done && s.mode === "solido" && s.lid === 110, JSON.stringify(s));
  check("entrada: la interfaz aparece después", await page.getByRole("toolbar").isVisible());
  await page.goto(`${base}/?lab`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 240000 });
  check("entrada: no se repite en la misma sesión", (await st(page)).intro === "done");
  await page.close();
}

// ── 2 · Clics rápidos en mitad de la animación: el estado final es el del último gesto ───────────────
const page = await open("?lab", undefined, true);
{
  const bar = page.getByRole("toolbar");
  for (let i = 0; i < 5; i++) {
    await bar.getByRole("button", { name: /^(Despiezar|Montar)/ }).click();
    await page.waitForTimeout(120);
  }
  const s = await st(page);
  check("clics rápidos: el objetivo es el del último clic (5 → despiezado)", s.explode === 1, JSON.stringify({ explode: s.explode }));
  // Sin GPU el equipo dibuja a menos de 1 fps y el motor limita dt a 50 ms por fotograma (no salta):
  // la animación se estira en el tiempo, así que se pide convergencia, no un plazo.
  check("clics rápidos: el dibujo llega al objetivo", await settle(page, () => window.__lab.state().drawn > 0.995, undefined, 400000));
  for (const k of ["2", "3", "4", "1"]) await page.keyboard.press(k);
  check("teclas de modo seguidas: gana la última", (await st(page)).mode === "solido");
  // Revertir a mitad: despiezar y montar antes de terminar vuelve a 0 desde el punto actual.
  await page.keyboard.press("e");
  await settle(page, () => window.__lab.state().drawn < 0.9, undefined, 120000);
  const a = (await st(page)).drawn;
  await page.keyboard.press("e");
  await page.waitForTimeout(4000);
  const b = (await st(page)).drawn;
  const s2 = await st(page);
  // Al revertir, el despiece sigue desde donde estaba (sin saltar a 0 ni a 1) y ya va hacia arriba.
  check("revertir a mitad: sigue desde el punto actual, sin saltos", s2.explode === 1 && b >= a && b < 1 && a > 0.05, `antes ${a.toFixed(3)} → después ${b.toFixed(3)}`);
}

// ── 3 · Ambiente ────────────────────────────────────────────────────────────────────────────────────
{
  await page.getByRole("button", { name: /Cambiar a ambiente/ }).first().click();
  check("ambiente: cambia a profunda", (await page.evaluate(() => document.documentElement.dataset.ambient)) === "profunda");
  await page.getByRole("button", { name: /Cambiar a ambiente/ }).first().click();
  check("ambiente: vuelve a clara", (await page.evaluate(() => document.documentElement.dataset.ambient)) === "clara");
}

// ── 4 · Taller completo, adelante y atrás, con teclado ──────────────────────────────────────────────
{
  await page.evaluate(() => window.__lab.freeze());
  await page.keyboard.press("t");
  for (let i = 0; i < 13; i++) {
    await page.keyboard.press("ArrowRight");
    await settle(page, (n) => window.__lab.state().stepDrawn === n, i + 1, 30000);
  }
  let s = await st(page);
  check("taller: los 13 pasos hacia delante", s.step === 13 && s.stepDrawn === 13, JSON.stringify({ step: s.step, drawn: s.stepDrawn }));
  for (let i = 13; i > 0; i--) {
    await page.keyboard.press("ArrowLeft");
    await settle(page, (n) => window.__lab.state().stepDrawn === n, i - 1, 30000);
  }
  s = await st(page);
  check("taller: los 13 pasos hacia atrás hasta montado", s.step === 0 && s.stepDrawn === 0, JSON.stringify({ step: s.step, drawn: s.stepDrawn }));
  await page.keyboard.press("Escape");
}

// ── 5 · axe: WCAG 2.2 AA, sin incidencias graves ni críticas en cada estado de la interfaz ──────────
async function axe(p, label) {
  await p.addScriptTag({ path: AXE });
  const r = await p.evaluate(() =>
    window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }),
  );
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const detail = bad.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`).join("; ");
  check(`axe: ${label}`, bad.length === 0, detail);
  return r;
}
{
  await page.waitForTimeout(800);
  await axe(page, "inicio");
  await page.evaluate(() => window.__lab.select("ram"));
  await page.waitForTimeout(1500);
  await axe(page, "panel de pieza");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Piezas y filtros/ }).click();
  await page.waitForTimeout(600);
  await axe(page, "cajón de piezas y filtros");
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.__lab.challenge("order", 1));
  await page.waitForTimeout(800);
  await axe(page, "reto de ordenar");
  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  await page.waitForTimeout(1200);
  await axe(page, "taller");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  await page.keyboard.press("?");
  await page.waitForTimeout(500);
  await axe(page, "ayuda");
  await page.keyboard.press("Escape");
  // Colección: el portátil disponible y los que vendrán, que informan pero no son botones.
  await page.getByRole("button", { name: /Atlas de hardware/ }).focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  {
    const c = await page.evaluate(() => {
      const d = document.querySelector("dialog[open]");
      const soon = [...d.querySelectorAll(".device-card[data-soon]")];
      return { cards: d.querySelectorAll(".device-card").length, soon: soon.length, soonButtons: soon.reduce((n, e) => n + e.querySelectorAll("button, a[href]").length, 0) };
    });
    check("colección: 12 fichas, 11 próximamente y ninguna con botón", c.cards === 12 && c.soon === 11 && c.soonButtons === 0, JSON.stringify(c));
  }
  await axe(page, "colección");
  await page.getByRole("button", { name: "Seguir explorando" }).click();
  await page.waitForTimeout(400);
  check("colección: «Seguir explorando» la cierra", await page.evaluate(() => !document.querySelector("dialog[open]")));
  await page.evaluate(() => window.__lab.setAmbient("profunda"));
  await page.evaluate(() => window.__lab.select("cooling"));
  await page.waitForTimeout(1500);
  await axe(page, "panel en ambiente profunda");
  await page.evaluate(() => window.__lab.select(null));
  await page.getByRole("button", { name: /Atlas de hardware/ }).focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(600);
  await axe(page, "colección en ambiente profunda");
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.__lab.setAmbient("clara"));
  await page.keyboard.press("Escape");
}
// Una sola página viva cada vez: dos contextos WebGL por software agotan la memoria de un equipo de 4 GB.
await page.close();
{
  // El teléfono más estrecho de la matriz, con pantalla táctil (puntero grueso: objetivos de 44 px).
  const m = await open("?lab", { width: 360, height: 800 }, true, true);
  const bar = await m.getByRole("toolbar").boundingBox();
  check("móvil táctil 360 px: la barra cabe en una fila", bar !== null && bar.height < 70, JSON.stringify(bar));
  await m.evaluate(() => window.__lab.select("battery"));
  await m.waitForTimeout(1500);
  await axe(m, "móvil con hoja de pieza");
  // Mínimo de 24 px de WCAG 2.5.8 en todo lo pulsable.
  const small = await m.evaluate(() =>
    [...document.querySelectorAll("button, a[href], input, [role=slider]")]
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
      .map(({ e }) => e.getAttribute("aria-label") || e.textContent?.trim().slice(0, 30)),
  );
  check("móvil: ningún objetivo por debajo de 24 px", small.length === 0, small.join(", "));
  await m.evaluate(() => window.__lab.select(null));
  await m.waitForTimeout(800);
  await m.getByRole("button", { name: "Más opciones" }).click();
  await m.getByRole("button", { name: "Colección" }).click();
  await m.waitForTimeout(600);
  await axe(m, "móvil: colección");
  const cols = await m.evaluate(() => getComputedStyle(document.querySelector(".collection")).gridTemplateColumns.split(" ").length);
  check("móvil: la colección va a dos columnas", cols === 2, String(cols));
  await m.keyboard.press("Escape");
  await m.close();
}

// ── 6 · Solo teclado: todo el recorrido se alcanza con Tab y el foco siempre se ve ──────────────────
{
  const k = await open("?lab");
  const seen = [];
  const noRing = [];
  for (let i = 0; i < 70; i++) {
    await k.keyboard.press("Tab");
    const f = await k.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      // El indicador puede estar en el propio control o en su contenedor (:focus-within).
      const hasRing = (el) => {
        const cs = getComputedStyle(el);
        return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      };
      const ring = hasRing(e) || (e.parentElement && hasRing(e.parentElement)) || (e.parentElement?.parentElement && hasRing(e.parentElement.parentElement));
      const label = e.getAttribute("aria-label") || e.getAttribute("aria-valuetext") || e.textContent || e.getAttribute("placeholder") || e.tagName;
      return { name: label.trim().slice(0, 40), ring };
    });
    if (!f) continue;
    seen.push(f.name);
    if (!f.ring) noRing.push(f.name);
  }
  const must = [/Buscar/, /Aprender/, /Piezas y filtros/, /Memoria/, /Estratos|Despiece|%/, /Sólido/, /Taller/];
  const missing = must.filter((r) => !seen.some((n) => r.test(n))).map(String);
  check("teclado: Tab alcanza buscador, aprender, sistemas, cajón, regla y barra de modos", missing.length === 0, `faltan ${missing.join(", ")}`);
  check("teclado: el foco siempre es visible", noRing.length === 0, [...new Set(noRing)].join(", "));
  // Tarea completa sin ratón: abrir el cajón, elegir una pieza del árbol, leerla y volver.
  await k.getByRole("button", { name: /Piezas y filtros/ }).focus();
  await k.keyboard.press("Enter");
  await k.waitForTimeout(500);
  await k.locator(".tree__item").first().focus();
  await k.keyboard.press("ArrowDown");
  await k.keyboard.press("Enter");
  const sel = await settle(k, () => window.__lab.state().selected !== null, undefined, 20000);
  check("teclado: el árbol elige una pieza con flechas e Intro", sel, JSON.stringify(await st(k)));
  await k.keyboard.press("Escape");
  await k.keyboard.press("Escape");
  await k.keyboard.press("Escape");
  await k.keyboard.press("/");
  await k.keyboard.type("ventilador");
  await k.keyboard.press("Enter");
  check("teclado: / busca «ventilador» y lo selecciona", await settle(k, () => ["fans", "cooling"].includes(window.__lab.state().selected ?? ""), undefined, 20000));

// ── 7 · Pérdida del contexto WebGL: aviso, recuperación y la escena vuelve a responder ──────────────
  await k.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    window.__lose = gl.getExtension("WEBGL_lose_context");
    window.__lose.loseContext();
  });
  const notice = await k.getByText(/Recuperando la vista 3D/).isVisible({ timeout: 5000 }).catch(() => false);
  check("contexto perdido: se avisa", notice || (await k.getByText(/Recuperando la vista 3D/).count()) > 0);
  await k.evaluate(() => window.__lose.restoreContext());
  const back = await settle(k, () => document.querySelector('[role="toolbar"]') !== null && !document.body.innerText.includes("Recuperando"), undefined, 240000);
  check("contexto recuperado: la escena se vuelve a montar", back);
  await k.evaluate(() => window.__lab.select("ram"));
  await k.waitForTimeout(2000);
  const stats = await k.evaluate(() => window.__lab.stats());
  check("contexto recuperado: dibuja y selecciona", stats.calls > 0 && (await st(k)).selected === "ram", JSON.stringify(stats));

  await k.close();
}


await browser.close();
check("cero errores de consola", errors.length === 0, errors.slice(0, 5).join(" | "));
console.log(fails.length ? `\n${fails.length} fallos` : "\nTodo correcto");
process.exit(fails.length ? 1 : 0);
