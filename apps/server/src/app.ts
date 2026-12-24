import Fastify, { type FastifyInstance } from "fastify";
import compress from "@fastify/compress";
import helmet from "@fastify/helmet";
import fastifyStatic from "@fastify/static";
import { existsSync } from "node:fs";
import { catalog, deviceQuery } from "@estrato/content";

export type AppOptions = { webRoot?: string; logger?: boolean };

export async function buildApp({ webRoot, logger = false }: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        // Los estilos en línea los usa React para posiciones calculadas.
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        workerSrc: ["'self'", "blob:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
    crossOriginEmbedderPolicy: false,
  });
  await app.register(compress, { global: true, encodings: ["br", "gzip"] });

  app.get("/api/health", async () => ({ status: "ok", uptime: Math.round(process.uptime()) }));

  app.get("/api/devices", async (req, reply) => {
    const parsed = deviceQuery.safeParse(req.query);
    if (!parsed.success) return reply.code(400).send({ error: "consulta-no-valida", issues: parsed.error.issues });
    const { kind, status, q } = parsed.data;
    const needle = q?.toLocaleLowerCase("es");
    const items = catalog.filter(
      (d) =>
        (!kind || d.kind === kind) &&
        (!status || d.status === status) &&
        (!needle || d.name.es.toLocaleLowerCase("es").includes(needle) || d.name.en.toLowerCase().includes(needle)),
    );
    return { items, total: items.length };
  });

  app.get<{ Params: { slug: string } }>("/api/devices/:slug", async (req, reply) => {
    const device = catalog.find((d) => d.slug === req.params.slug);
    if (!device) return reply.code(404).send({ error: "no-encontrado" });
    return device;
  });

  if (webRoot && existsSync(webRoot)) {
    await app.register(fastifyStatic, {
      root: webRoot,
      wildcard: false,
      setHeaders(res, path) {
        // Recursos con hash: caché larga e inmutable. El HTML siempre se revalida.
        if (/[\\/]assets[\\/]/.test(path)) res.header("Cache-Control", "public, max-age=31536000, immutable");
        else res.header("Cache-Control", "no-cache");
      },
    });
    app.setNotFoundHandler((req, reply) => {
      // Un recurso o una ruta de API inexistente es un 404 real; el resto de rutas son la SPA.
      if (req.url.startsWith("/api/") || req.url.startsWith("/assets/")) return reply.code(404).send({ error: "no-encontrado" });
      return reply.header("Cache-Control", "no-cache").sendFile("index.html");
    });
  }
  return app;
}
