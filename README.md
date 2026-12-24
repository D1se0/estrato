# Estrato · Atlas 3D de hardware

Explora, desmonta y entiende un portátil por dentro. Estado actual: **fase 3 (interior)**.

## Arranque

```bash
npm install
npm run dev        # web en http://localhost:5173 (la API se sirve con el servidor de producción)
npm run build && npm start   # producción en http://127.0.0.1:4173 (PORT/HOST configurables)
npm test           # pruebas unitarias (Vitest)
npm run typecheck
```

Requiere Node.js 22 o superior.

## Estructura

```
apps/web/src/
  app/        raíz de la aplicación y detección de WebGL 2
  scene/      Canvas, cámara, luz de estudio, ciclorama, polvo, posprocesado y window.__lab
  devices/laptop/  dimensions.ts (única fuente de medidas), registry.ts (piezas y volúmenes),
                   cables.ts y display.ts (recorridos y capas), parts/ (board/, interior/, keyboard/), materials/
  engine/     código independiente del dispositivo (geometría por barrido, texturas, azar con semilla)
  ui/         componentes de interfaz y cristal
  store/      estado global (Zustand)
apps/server/  Fastify: build, /api/devices, /api/devices/:slug, /api/health, CSP y caché
packages/content/  esquemas Zod y catálogo de dispositivos
tests/        unit/ (Vitest) y visual/ (capturas con playwright-core)
docs/captures/  capturas de cada ronda de revisión
```

## Capturas

`node tests/visual/shoot.mjs <url> <carpeta> nombre:query:ancho:alto:azimut:polar:distancia:ambiente:tapa:objetivo:ocultar ...`

`ocultar` son prefijos de nombre separados por «+». Por ejemplo, `chassis.bottomcover` deja ver el interior desde abajo. Con `MESHES=1` también lista las mallas más pesadas.

Usa el Chromium del sistema (`CHROMIUM_PATH` para otro). Sin GPU renderiza por software: sirve para revisar la imagen, no para medir fps.

Decisiones en `DECISIONS.md` y licencias en `CREDITS.md`.
