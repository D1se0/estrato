// Capturas deterministas de la escena. Uso:
//   node tests/visual/shoot.mjs <url-base> <carpeta-salida> nombre:query:ancho:alto:azimut:polar:distancia:ambiente:tapa:objetivo:ocultar ...
//   objetivo = "x,y,z" en unidades de escena (opcional). tapa = grados (opcional).
//   Undécimo campo opcional: prefijos de nombre a ocultar, separados por «+».
//   Duodécimo campo opcional: acciones del laboratorio separadas por «,», p. ej.
//   explode=0.5,mode=rayosx,select=cpu,cut=0.4,isolate=1,hover=battery,step=3.5,dir=-1,flow=datos+calor,key=2,
//   lang=en,level=tecnico,filter=memoria+almacenamiento,diff=facil,upgr=1,find=0,order=1. Acciones de interfaz, después:
//   btn=<nombre accesible del botón> (clic), type=<texto> (en el campo con foco), press=<tecla>, scroll=<px del panel>. Sin pose de cámara, la
//   cámara queda donde la deje el vuelo automático de la selección o del despiece.
// Usa el Chromium del sistema (o CHROMIUM_PATH). Sin GPU real renderiza por software: válido para
// revisar imagen, no para medir fps.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [base = "http://localhost:5173", out = "docs/captures/tmp", ...specs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const shots = (specs.length ? specs : ["home"]).map((s) => {
  const [name, query, w, h, az, po, di, amb, lid, tgt, hide, act] = s.split(":");
  return {
    name,
    query: query || "",
    w: +w || 1440,
    h: +h || 900,
    pose: az ? { azimuth: +az, polar: +po, distance: +di, ...(tgt ? { target: tgt.split(",").map(Number) } : {}) } : null,
    amb: amb || "clara",
    lid: lid === undefined || lid === "" ? null : +lid,
    // Prefijos de nombre a ocultar, separados por «+» (p. ej. chassis.bottomcover+chassis.screws).
    hide: hide ? hide.split("+") : [],
    act: act ? act.split(",").map((a) => a.split("=")) : [],
  };
});

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const errors = [];
for (const s of shots) {
  // Por debajo de 900 px se emula un teléfono (puntero grueso): la app ajusta DPR, sombras y fps objetivo.
  const phone = s.w < 900 && process.env.PHONE !== "0";
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
  // Aviso conocido de @react-three/fiber 9.8 (usa THREE.Clock internamente); no procede de este proyecto.
  const known = (t) => t.includes("THREE.Clock: This module has been deprecated");
  page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !known(m.text())) errors.push(`${s.name} [${m.type()}]: ${m.text().slice(0, 400)}`); });
  page.on("pageerror", (e) => errors.push(`${s.name}: ${e.message}`));
  await page.goto(`${base}/?lab${s.query ? "&" + s.query : ""}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__lab?.ready === true, null, { timeout: 180000 });
  await page.evaluate(({ amb, lid, hide, act }) => {
    const L = window.__lab;
    L.freeze();
    if (hide.length) L.hide(hide);
    L.setAmbient(amb);
    if (lid !== null) L.setLid(lid);
    for (const [k, v] of act) {
      if (k === "explode") L.setExplode(+v);
      else if (k === "mode") L.setMode(v);
      else if (k === "select") L.select(v);
      else if (k === "isolate") L.isolate(v === "1");
      else if (k === "cut") L.setCut(+v);
      else if (k === "hover") L.hover(v);
      else if (k === "step") L.setStep(+v);
      else if (k === "dir") L.setDirection(+v);
      else if (k === "flow") L.setFlows(v.split("+"));
      else if (k === "key") L.setKeyStage(+v);
      else if (k === "lang") L.setLocale(v);
      else if (k === "level") L.setLevel(v);
      else if (k === "filter") L.setFilter({ systems: v ? v.split("+") : [] });
      else if (k === "diff") L.setFilter({ difficulty: v || null });
      else if (k === "upgr") L.setFilter({ upgradeable: v === "1" });
      else if (k === "find") L.challenge("find", +v);
      else if (k === "order") L.challenge("order", +v);
    }
  }, s);
  // Deja que la selección o el despiece terminen su vuelo antes de fijar la cámara.
  if (s.act.length) await page.waitForTimeout(4000);
  for (const [k, v] of s.act) {
    if (k === "btn") await page.getByRole("button", { name: v, exact: false }).first().click({ timeout: 60000 });
    else if (k === "type") await page.keyboard.type(v, { delay: 30 });
    else if (k === "press") await page.keyboard.press(v);
    else if (k === "scroll") await page.evaluate((y) => document.querySelector(".panel, .drawer")?.scrollTo({ top: y }), +v);
    else continue;
    await page.waitForTimeout(1200);
  }
  if (s.pose) await page.evaluate((pose) => window.__lab.setCamera(pose), s.pose);
  await page.waitForTimeout(3000);
  // Hasta que no quede ningún sombreado compilándose (si no, faltarían piezas en la imagen).
  for (let i = 0; i < 60 && (await page.evaluate(() => window.__lab.pendingPrograms())) > 0; i++) {
    await page.evaluate(() => window.__lab.redraw());
    await page.waitForTimeout(1000);
  }
  await page.evaluate(() => window.__lab.redraw());
  await page.waitForTimeout(1500);
  const file = join(out, `${s.name}.png`);
  // Sin animaciones CSS: con el render por software saturado, una animación de entrada puede no
  // haber avanzado al capturar (el panel saldría transparente).
  await page.screenshot({ path: file, animations: "disabled", timeout: 120000 });
  // Un fotograma más para medir en régimen estable (el primero incluye el horneado del entorno).
  await page.evaluate(() => window.__lab.redraw());
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(() => window.__lab.stats());
  console.log(file, JSON.stringify(stats));
  if (process.env.MESHES) console.log(JSON.stringify(await page.evaluate(() => window.__lab.meshes())));
  await page.close();
}
await browser.close();
if (errors.length) { console.log("CONSOLA:\n" + errors.join("\n")); process.exitCode = 1; }
