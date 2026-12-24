import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { buildApp } from "./app.js";

const webRoot = resolve(fileURLToPath(new URL(".", import.meta.url)), "../../web/dist");
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? "127.0.0.1";

const app = await buildApp({ webRoot, logger: true });
await app.listen({ port, host });
