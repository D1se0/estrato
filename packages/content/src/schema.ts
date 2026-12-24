import { z } from "zod";

export const deviceKind = z.enum(["portatil", "sobremesa", "grafica", "placa-base", "movil", "consola"]);
export const deviceStatus = z.enum(["disponible", "en-preparacion"]);
export const locale = z.enum(["es", "en"]);

const localized = z.object({ es: z.string().min(1), en: z.string().min(1) });

export const deviceSummary = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  kind: deviceKind,
  status: deviceStatus,
  name: localized,
  tagline: localized,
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
