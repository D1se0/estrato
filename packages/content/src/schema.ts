import { z } from "zod";

export const deviceKind = z.enum(["portatil", "movil", "sobremesa", "grafica", "placa-base", "tableta", "consola", "consola-sobremesa", "monitor", "reloj", "auriculares", "router"]);
export const deviceStatus = z.enum(["disponible", "en-preparacion"]);
export const locale = z.enum(["es", "en"]);

const localized = z.object({ es: z.string().min(1), en: z.string().min(1) });

export const deviceSummary = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  kind: deviceKind,
  status: deviceStatus,
  name: localized,
  tagline: localized,
  /** Lo que esconde por dentro: lo que se aprenderá al desmontarlo (de 2 a 4 rasgos). */
  highlights: z.array(localized).min(2).max(4),
  partCount: z.number().int().nonnegative(),
});

export type DeviceSummary = z.infer<typeof deviceSummary>;
export type DeviceKind = z.infer<typeof deviceKind>;
export type Locale = z.infer<typeof locale>;

export const deviceQuery = z.object({
  kind: deviceKind.optional(),
  status: deviceStatus.optional(),
  q: z.string().trim().max(60).optional(),
});

/* ——— Contenido didáctico por dispositivo e idioma (sección 8) ——— */

const text = z.string().trim().min(1);
export const source = z.object({ title: text, url: z.url() });
/** «comun»: vale para casi cualquier portátil. «modelo»: propio de este equipo ficticio. */
export const specScope = z.enum(["comun", "modelo"]);
export const spec = z.object({ label: text, value: text, scope: specScope });
export const readingLevel = z.enum(["basico", "intermedio", "tecnico"]);

export const partContent = z.object({
  name: text,
  /** Qué es, en una frase. */
  what: text,
  /** Analogía cotidiana que no engañe. */
  analogy: text,
  /** Qué hace, en los tres niveles de lectura. */
  levels: z.object({ basico: text, intermedio: text, tecnico: text }),
  specs: z.array(spec).min(2),
  /** Por qué se conecta con cada pieza de `connectsTo` (clave: id de la pieza). */
  connections: z.record(z.string(), text),
  /** Cómo notas que falla. */
  failure: text,
  /** Si se puede sustituir y qué mirar antes de comprar. */
  buying: text,
  /** Dato curioso verificable, respaldado por `sources`. */
  fact: text,
  sources: z.array(source).min(1),
  /** Palabras con las que alguien buscaría la pieza (el nombre ya cuenta). */
  synonyms: z.array(text),
});

export const stepContent = z.object({
  title: text,
  assemble: text,
  action: text,
  assembleAction: text,
  tool: text,
  riskNote: text,
  why: text,
  warning: text.optional(),
});

export const flowContent = z.object({ label: text, summary: text });

export const deviceContent = z.object({
  locale,
  parts: z.record(z.string(), partContent),
  steps: z.array(stepContent).length(13),
  flows: z.object({ datos: flowContent, energia: flowContent, calor: flowContent }),
  keystroke: z.object({ label: text, stages: z.array(z.object({ title: text, text })).length(6) }),
  /** Nombre de cada capa del despiece (clave: id de la capa). */
  layers: z.record(z.string(), text),
  challenges: z.object({
    find: z.array(z.object({ prompt: text, answer: z.string(), why: text })).min(6),
    order: z.object({ prompt: text, why: text }),
  }),
});

export type PartContent = z.infer<typeof partContent>;
export type StepContent = z.infer<typeof stepContent>;
export type DeviceContent = z.infer<typeof deviceContent>;
export type ReadingLevel = z.infer<typeof readingLevel>;
