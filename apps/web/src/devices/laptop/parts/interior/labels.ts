import { MeshPhysicalMaterial, PlaneGeometry } from "three";
import { canvasTexture } from "../../materials/interior";
import { MONO } from "../board/textures";

const SANS = '"Schibsted Grotesk Variable", Arial, sans-serif';
export type LabelLine = { text: string; size: number; weight?: number; mono?: boolean; color?: string };

/**
 * Etiqueta adhesiva (mm). Se coloca mirando hacia −Y: con el frente del equipo arriba de la vista
 * desde abajo, el texto se lee derecho.
 */
export function label(w: number, d: number, opts: { bg: string; fg: string; lines: LabelLine[]; icons?: ("recycle" | "warning" | "nofire")[]; border?: boolean }) {
  const ppm = 14;
  const c = document.createElement("canvas");
  c.width = Math.round(w * ppm);
  c.height = Math.round(d * ppm);
  const ctx = c.getContext("2d")!;
  ctx.scale(ppm, ppm);
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, w, d);
  if (opts.border) {
    ctx.strokeStyle = opts.fg;
    ctx.lineWidth = 0.18;
    ctx.strokeRect(0.8, 0.8, w - 1.6, d - 1.6);
  }
  let y = 2.2;
  for (const l of opts.lines) {
    ctx.font = `${l.weight ?? 500} ${l.size}px ${l.mono ? MONO : SANS}`;
    ctx.fillStyle = l.color ?? opts.fg;
    ctx.textBaseline = "top";
    ctx.fillText(l.text, 2, y, w - 4);
    y += l.size * 1.45;
  }
  let x = w - 2;
  for (const icon of opts.icons ?? []) {
    const s = 6;
    x -= s;
    drawIcon(ctx, icon, x, d - s - 2, s, opts.fg);
    x -= 1.5;
  }
  const t = canvasTexture(c);
  const mat = new MeshPhysicalMaterial({ name: "etiqueta", map: t, roughness: 0.55, clearcoat: 0.2, polygonOffset: true, polygonOffsetFactor: -2 });
  const geo = new PlaneGeometry(w, d);
  geo.rotateX(Math.PI / 2); // normal hacia −Y, v hacia +Z
  return { geo, mat };
}

function drawIcon(ctx: CanvasRenderingContext2D, kind: "recycle" | "warning" | "nofire", x: number, y: number, s: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = s * 0.07;
  if (kind === "warning") {
    ctx.beginPath();
    ctx.moveTo(s / 2, s * 0.08);
    ctx.lineTo(s * 0.95, s * 0.9);
    ctx.lineTo(s * 0.05, s * 0.9);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(s * 0.47, s * 0.35, s * 0.06, s * 0.3);
    ctx.fillRect(s * 0.47, s * 0.72, s * 0.06, s * 0.07);
  } else if (kind === "recycle") {
    // Contenedor tachado (genérico)
    ctx.strokeRect(s * 0.25, s * 0.25, s * 0.5, s * 0.6);
    ctx.beginPath();
    ctx.moveTo(s * 0.18, s * 0.22);
    ctx.lineTo(s * 0.82, s * 0.22);
    ctx.moveTo(s * 0.1, s * 0.1);
    ctx.lineTo(s * 0.9, s * 0.95);
    ctx.moveTo(s * 0.9, s * 0.1);
    ctx.lineTo(s * 0.1, s * 0.95);
    ctx.stroke();
  } else {
    // Llama dentro de un círculo tachado
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.2);
    ctx.quadraticCurveTo(s * 0.75, s * 0.5, s * 0.6, s * 0.75);
    ctx.quadraticCurveTo(s * 0.5, s * 0.8, s * 0.4, s * 0.75);
    ctx.quadraticCurveTo(s * 0.28, s * 0.5, s * 0.5, s * 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.2, s * 0.2);
    ctx.lineTo(s * 0.8, s * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}
