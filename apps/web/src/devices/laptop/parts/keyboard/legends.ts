import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from "three";
import type { Key } from "./layout";

/** Rectángulo de una leyenda dentro del atlas, en UV (u0, v0, u1, v1). */
export type AtlasRect = [number, number, number, number];

const PX_PER_MM = 11;
const FONT = '"Schibsted Grotesk Variable", "Helvetica Neue", Arial, sans-serif';

/** Espera a que la tipografía de las leyendas esté cargada antes de dibujar el atlas. */
export function legendFontReady(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.all([document.fonts.load(`500 40px ${FONT}`), document.fonts.load(`600 40px ${FONT}`)]).then(() => undefined);
}

type G = CanvasRenderingContext2D;

function strokeIcon(g: G, name: string, cx: number, cy: number, s: number) {
  g.save();
  g.translate(cx, cy);
  g.lineWidth = Math.max(2, s * 0.11);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  switch (name) {
    case "⌫": // retroceso
      g.moveTo(-s * 0.55, 0); g.lineTo(-s * 0.25, -s * 0.32); g.lineTo(s * 0.5, -s * 0.32); g.lineTo(s * 0.5, s * 0.32); g.lineTo(-s * 0.25, s * 0.32); g.closePath();
      g.moveTo(-s * 0.02, -s * 0.12); g.lineTo(s * 0.24, s * 0.12); g.moveTo(s * 0.24, -s * 0.12); g.lineTo(-s * 0.02, s * 0.12);
      break;
    case "⇧": // mayúsculas
      g.moveTo(0, -s * 0.5); g.lineTo(s * 0.45, 0); g.lineTo(s * 0.2, 0); g.lineTo(s * 0.2, s * 0.42); g.lineTo(-s * 0.2, s * 0.42); g.lineTo(-s * 0.2, 0); g.lineTo(-s * 0.45, 0); g.closePath();
      break;
    case "⇥": // tabulador
      g.moveTo(-s * 0.5, 0); g.lineTo(s * 0.4, 0); g.moveTo(s * 0.15, -s * 0.25); g.lineTo(s * 0.4, 0); g.lineTo(s * 0.15, s * 0.25); g.moveTo(s * 0.5, -s * 0.3); g.lineTo(s * 0.5, s * 0.3);
      break;
    case "↵": // intro
      g.moveTo(s * 0.45, -s * 0.45); g.lineTo(s * 0.45, s * 0.12); g.lineTo(-s * 0.45, s * 0.12); g.moveTo(-s * 0.2, -s * 0.13); g.lineTo(-s * 0.45, s * 0.12); g.lineTo(-s * 0.2, s * 0.37);
      break;
    case "▲": case "▼": case "◀": case "▶": {
      const rot = { "▲": 0, "▶": Math.PI / 2, "▼": Math.PI, "◀": -Math.PI / 2 }[name];
      g.rotate(rot);
      g.moveTo(0, -s * 0.3); g.lineTo(s * 0.32, s * 0.22); g.lineTo(-s * 0.32, s * 0.22); g.closePath();
      g.fill();
      break;
    }
    case "sistema": // rombo genérico, sin marca
      g.moveTo(0, -s * 0.42); g.lineTo(s * 0.42, 0); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.42, 0); g.closePath();
      g.moveTo(0, -s * 0.16); g.lineTo(s * 0.16, 0); g.lineTo(0, s * 0.16); g.lineTo(-s * 0.16, 0); g.closePath();
      break;
    case "encendido":
      g.arc(0, s * 0.05, s * 0.38, -Math.PI * 0.32, Math.PI * 1.32);
      g.moveTo(0, -s * 0.48); g.lineTo(0, -s * 0.02);
      break;
    case "silencio":
    case "vol-menos":
    case "vol-mas":
      g.moveTo(-s * 0.5, -s * 0.15); g.lineTo(-s * 0.3, -s * 0.15); g.lineTo(-s * 0.05, -s * 0.38); g.lineTo(-s * 0.05, s * 0.38); g.lineTo(-s * 0.3, s * 0.15); g.lineTo(-s * 0.5, s * 0.15); g.closePath();
      if (name === "silencio") { g.moveTo(s * 0.15, -s * 0.15); g.lineTo(s * 0.45, s * 0.15); g.moveTo(s * 0.45, -s * 0.15); g.lineTo(s * 0.15, s * 0.15); }
      if (name !== "silencio") { g.moveTo(s * 0.18, -s * 0.18); g.arc(s * 0.05, 0, s * 0.22, -0.95, 0.95); }
      if (name === "vol-mas") { g.moveTo(s * 0.3, -s * 0.34); g.arc(s * 0.05, 0, s * 0.42, -0.95, 0.95); }
      break;
    case "brillo-menos":
    case "brillo-mas": {
      const rays = 8;
      g.arc(0, 0, s * 0.17, 0, Math.PI * 2);
      const len = name === "brillo-mas" ? 0.46 : 0.34;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        g.moveTo(Math.cos(a) * s * 0.27, Math.sin(a) * s * 0.27);
        g.lineTo(Math.cos(a) * s * len, Math.sin(a) * s * len);
      }
      break;
    }
    case "retroiluminacion": // tecla con rayos encima
      g.roundRect(-s * 0.34, -s * 0.02, s * 0.68, s * 0.4, s * 0.06);
      for (let i = -1; i <= 1; i++) { g.moveTo(i * s * 0.24, -s * 0.16); g.lineTo(i * s * 0.32, -s * 0.42); }
      break;
  }
  if (!"▲▼◀▶".includes(name)) g.stroke();
  g.restore();
}

const ICON_TEXT = new Set(["⌫", "⇧", "⇥", "↵", "▲", "▼", "◀", "▶"]);

function drawLegend(g: G, key: Key, x: number, y: number, w: number, h: number) {
  const L = key.legend;
  const pad = Math.min(w, h) * 0.16;
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";
  g.textBaseline = "alphabetic";
  const small = Math.min(h * 0.22, 30);

  if (L.icon) {
    // Teclas de función: número arriba a la izquierda, icono centrado.
    if (L.main) {
      g.font = `500 ${Math.round(small * 0.8)}px ${FONT}`;
      g.textAlign = "left";
      g.fillText(L.main, x + pad, y + pad + small * 0.6);
      strokeIcon(g, L.icon, x + w * 0.62, y + h * 0.55, h * 0.42);
    } else strokeIcon(g, L.icon, x + w / 2, y + h / 2, Math.min(w, h) * 0.46);
    return;
  }

  if (L.word) {
    const parts = L.main.split(" ");
    const icons = parts.filter((p) => ICON_TEXT.has(p));
    const words = parts.filter((p) => !ICON_TEXT.has(p)).join(" ");
    const isArrow = "▲▼◀▶".includes(L.main);
    if (isArrow) {
      strokeIcon(g, L.main, x + w / 2, y + h / 2, h * 0.5);
      return;
    }
    if (words) {
      g.font = `500 ${Math.round(small * (h < 100 ? 0.9 : 1))}px ${FONT}`;
      g.textAlign = "left";
      g.fillText(words, x + pad, y + h - pad);
    }
    for (const ic of icons) {
      const s = Math.min(h * 0.34, 44);
      if (ic === "↵") strokeIcon(g, ic, x + w - pad - s * 0.6, y + h * 0.3, s);
      else if (words) strokeIcon(g, ic, x + w - pad - s * 0.5, y + h - pad - s * 0.35, s * 0.8);
      else strokeIcon(g, ic, x + pad + s * 0.55, y + h - pad - s * 0.45, s);
    }
    return;
  }

  if (L.shift || L.alt) {
    const big = Math.round(h * 0.3);
    g.font = `500 ${big}px ${FONT}`;
    g.textAlign = "left";
    g.fillText(L.main, x + pad, y + h - pad);
    if (L.shift) g.fillText(L.shift, x + pad, y + pad + big * 0.78);
    if (L.alt) {
      g.font = `500 ${Math.round(big * 0.72)}px ${FONT}`;
      g.textAlign = "right";
      g.globalAlpha = 0.7;
      g.fillText(L.alt, x + w - pad, y + h - pad);
      g.globalAlpha = 1;
    }
    return;
  }

  // Letras: grandes y centradas.
  g.font = `500 ${Math.round(h * 0.38)}px ${FONT}`;
  g.textAlign = "center";
  const m = g.measureText(L.main);
  const asc = m.actualBoundingBoxAscent;
  g.fillText(L.main, x + w / 2, y + h / 2 + asc / 2);
}

/**
 * Dibuja todas las leyendas en un atlas (blanco sobre negro, canal R = cobertura) y devuelve
 * el rectángulo UV de cada tecla. Empaquetado por estantes; cada celda conserva la proporción
 * del capuchón para que el texto no se deforme.
 */
export function buildLegendAtlas(keys: Key[]) {
  const W = 2048;
  const margin = 6;
  const cells = keys.map((k) => ({ key: k, w: Math.ceil(k.w * PX_PER_MM), h: Math.ceil(k.h * PX_PER_MM) }));
  const order = [...cells].sort((a, b) => b.h - a.h);
  let x = margin, y = margin, shelf = 0;
  const placed = new Map<string, { x: number; y: number; w: number; h: number }>();
  for (const c of order) {
    if (x + c.w + margin > W) {
      x = margin;
      y += shelf + margin;
      shelf = 0;
    }
    placed.set(c.key.id, { x, y, w: c.w, h: c.h });
    x += c.w + margin;
    shelf = Math.max(shelf, c.h);
  }
  const H = 2 ** Math.ceil(Math.log2(y + shelf + margin));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const rects = new Map<string, AtlasRect>();
  for (const c of cells) {
    const p = placed.get(c.key.id)!;
    drawLegend(g, c.key, p.x, p.y, p.w, p.h);
    // UV: u hacia la derecha; v = 1 arriba del lienzo (flipY). La tecla se ve con Z hacia el usuario
    // como «abajo», así que el borde lejano de la tecla (z mínima) corresponde a la parte alta del lienzo.
    rects.set(c.key.id, [p.x / W, 1 - (p.y + p.h) / H, (p.x + p.w) / W, 1 - p.y / H]);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = NoColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  return { texture: tex, rects };
}
