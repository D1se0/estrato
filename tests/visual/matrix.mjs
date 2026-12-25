// Matriz de capturas del brief §13: tamaños × ambientes × estados. Lanza shoot.mjs por lotes (un
// navegador por lote, para no agotar memoria en equipos sin GPU) y deja un índice en <carpeta>/INDEX.md.
// Uso: node tests/visual/matrix.mjs <url-base> <carpeta> [completa|reducida|<filtros de nombre, separados por comas>]
//   Con filtros se toma toda la matriz completa y se quedan los nombres que contengan alguno.
//   completa: todos los estados en todos los tamaños y ambientes (~290 capturas).
//   reducida (por defecto): todos los estados en 1440×900 y una selección en los otros cuatro tamaños.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [base = "http://localhost:4173", out = "docs/captures/f7/matriz", mode = "reducida"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const SIZES = [
  [1440, 900],
  [1920, 1080],
  [1024, 768],
  [390, 844],
  [360, 800],
];
const AMBIENTS = ["clara", "profunda"];
// nombre → [tapa, acciones]
const STATES = {
  cerrado: ["0", ""],
  abierto: ["", ""],
  "despiece-25": ["", "explode=0.25"],
  "despiece-50": ["", "explode=0.5"],
  "despiece-75": ["", "explode=0.75"],
  "despiece-100": ["", "explode=1"],
  "modo-solido": ["", "mode=solido"],
  "modo-rayosx": ["", "mode=rayosx"],
  "modo-constelacion": ["", "mode=constelacion"],
  "modo-corte": ["", "mode=corte"],
  ...Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`taller-${String(i + 1).padStart(2, "0")}`, ["", `step=${i + 1}`]])),
  "cerca-cpu": ["", "select=cpu"],
  "cerca-ram": ["", "select=ram"],
  "cerca-ssd": ["", "select=ssd"],
  "cerca-ventilador": ["", "select=fans"],
  "cerca-tecla": ["", "select=keycaps"],
  "cerca-puertos": ["", "select=ports"],
};
const SMALL = ["cerrado", "abierto", "despiece-100", "modo-rayosx", "taller-06", "cerca-ram"];

const specs = [];
for (const [w, h] of SIZES)
  for (const amb of AMBIENTS)
    for (const [state, [lid, act]] of Object.entries(STATES)) {
      const name = `${w}x${h}-${amb}-${state}`;
      if (mode === "reducida") {
        if (!(w === 1440 && h === 900) && !SMALL.includes(state)) continue;
      } else if (mode !== "completa" && !mode.split(",").some((f) => name.includes(f))) continue;
      specs.push(`${name}::${w}:${h}::::${amb}:${lid}:::${act}`);
    }

const BATCH = 8;
const log = [];
for (let i = 0; i < specs.length; i += BATCH) {
  const chunk = specs.slice(i, i + BATCH);
  const res = execFileSync("node", [join("tests", "visual", "shoot.mjs"), base, out, ...chunk], { encoding: "utf8", maxBuffer: 1 << 24 });
  const lines = res.split("\n").filter((l) => l.startsWith(out));
  log.push(...lines);
  console.log(`${Math.min(i + BATCH, specs.length)}/${specs.length}`);
}
writeFileSync(
  join(out, "INDEX.md"),
  `# Matriz de capturas (${mode})\n\nCada línea: archivo y estadísticas del fotograma (llamadas de dibujo, triángulos…).\n\n` +
    log.map((l) => `- ${l.replace(out + "/", "")}`).join("\n") +
    "\n",
);
console.log(`${log.length} capturas en ${out}`);
