import { CanvasTexture, SRGBColorSpace } from "three";
import { rng } from "../../../engine/random";
import { LAPTOP } from "../dimensions";

/**
 * Imagen de la pantalla encendida: una interfaz abstracta original (no un sistema operativo real).
 * Un paisaje de estratos en ceniza con ventanas de cristal y una sola brasa. Cubre todo el cristal:
 * el marco queda negro y solo el área activa emite.
 */
export function screenTexture() {
  const { lid } = LAPTOP;
  const gw = lid.width - lid.glass.inset * 2;
  const gd = lid.depth - lid.glass.inset * 2;
  const W = 2048;
  const H = Math.round((W * gd) / gw);
  const px = W / gw; // píxeles por mm
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);

  // Área activa: centrada en X; su borde superior a topBezel del canto superior del cristal.
  const aw = lid.active.width * px;
  const ah = lid.active.height * px;
  const ax = (W - aw) / 2;
  const ay = lid.active.topBezel * px;
  g.save();
  g.beginPath();
  g.rect(ax, ay, aw, ah);
  g.clip();

  // Fondo: degradado de ceniza profunda.
  const bg = g.createLinearGradient(0, ay, 0, ay + ah);
  bg.addColorStop(0, "#3d4043");
  bg.addColorStop(0.55, "#2c2e31");
  bg.addColorStop(1, "#1f2123");
  g.fillStyle = bg;
  g.fillRect(ax, ay, aw, ah);

  // Estratos: capas onduladas superpuestas, cada una algo más clara.
  const r = rng(2026);
  const layers = 7;
  for (let i = 0; i < layers; i++) {
    const base = ay + ah * (0.42 + i * 0.075);
    const amp = ah * (0.02 + r() * 0.03);
    const f = 1.2 + r() * 1.6;
    const ph = r() * Math.PI * 2;
    g.beginPath();
    g.moveTo(ax, ay + ah);
    for (let x = 0; x <= aw; x += 8) {
      const t = x / aw;
      g.lineTo(ax + x, base + Math.sin(t * Math.PI * f + ph) * amp + Math.sin(t * 11 + ph) * amp * 0.15);
    }
    g.lineTo(ax + aw, ay + ah);
    g.closePath();
    const shade = 52 + i * 14;
    g.fillStyle = `rgb(${shade} ${shade + 2} ${shade + 4} / 0.55)`;
    g.fill();
    g.strokeStyle = `rgb(231 232 232 / ${0.05 + i * 0.012})`;
    g.lineWidth = 2;
    g.stroke();
  }

  // Una brasa: el único acento cálido.
  const ex = ax + aw * 0.68;
  const ey = ay + ah * 0.47;
  const glow = g.createRadialGradient(ex, ey, 0, ex, ey, 70);
  glow.addColorStop(0, "rgb(217 130 91 / 0.9)");
  glow.addColorStop(0.25, "rgb(217 130 91 / 0.35)");
  glow.addColorStop(1, "rgb(217 130 91 / 0)");
  g.fillStyle = glow;
  g.fillRect(ex - 80, ey - 80, 160, 160);

  // Ventanas de cristal abstractas.
  const panel = (x: number, y: number, w: number, h: number, a: number) => {
    const rr = 18;
    g.beginPath();
    g.roundRect(ax + x * aw, ay + y * ah, w * aw, h * ah, rr);
    g.fillStyle = `rgb(244 244 243 / ${a})`;
    g.fill();
    g.strokeStyle = "rgb(255 255 255 / 0.18)";
    g.lineWidth = 2;
    g.stroke();
  };
  panel(0.06, 0.1, 0.34, 0.42, 0.1);
  panel(0.44, 0.08, 0.22, 0.2, 0.07);
  // Líneas de «texto» abstractas dentro de la primera ventana.
  g.fillStyle = "rgb(231 232 232 / 0.5)";
  g.beginPath();
  g.roundRect(ax + aw * 0.085, ay + ah * 0.15, aw * 0.16, 12, 6);
  g.fill();
  g.fillStyle = "rgb(231 232 232 / 0.22)";
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.roundRect(ax + aw * 0.085, ay + ah * (0.22 + i * 0.045), aw * (0.27 - (i % 3) * 0.05), 8, 4);
    g.fill();
  }
  // Barra inferior mínima.
  g.beginPath();
  g.roundRect(ax + aw * 0.36, ay + ah * 0.925, aw * 0.28, ah * 0.045, 22);
  g.fillStyle = "rgb(244 244 243 / 0.12)";
  g.fill();
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc(ax + aw * (0.41 + i * 0.045), ay + ah * 0.9475, ah * 0.011, 0, Math.PI * 2);
    g.fillStyle = i === 2 ? "rgb(217 130 91 / 0.85)" : "rgb(231 232 232 / 0.45)";
    g.fill();
  }
  g.restore();

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
