import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../apps/server/src/app";

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(() => app.close());

describe("API", () => {
  it("health", async () => {
    const r = await app.inject("/api/health");
    expect(r.statusCode).toBe(200);
    expect(r.json().status).toBe("ok");
  });
  it("lista y filtra dispositivos", async () => {
    const all = (await app.inject("/api/devices")).json();
    expect(all.total).toBe(12);
    const soon = (await app.inject("/api/devices?status=en-preparacion")).json();
    expect(soon.total).toBe(11);
    const ready = (await app.inject("/api/devices?status=disponible")).json();
    expect(ready.items.map((d: { slug: string }) => d.slug)).toEqual(["portatil-14"]);
    const q = (await app.inject("/api/devices?q=gráfica")).json();
    expect(q.items[0].kind).toBe("grafica");
  });
  it("rechaza filtros no válidos", async () => {
    expect((await app.inject("/api/devices?kind=tostadora")).statusCode).toBe(400);
  });
  it("detalle y 404", async () => {
    expect((await app.inject("/api/devices/portatil-14")).json().kind).toBe("portatil");
    expect((await app.inject("/api/devices/no-existe")).statusCode).toBe(404);
  });
  it("cabeceras de seguridad", async () => {
    const r = await app.inject("/api/health");
    expect(r.headers["content-security-policy"]).toContain("default-src 'self'");
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
  });
});
