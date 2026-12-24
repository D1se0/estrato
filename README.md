# Estrato · Atlas 3D de hardware

Explora, desmonta y entiende un portátil por dentro. Estado actual: **fase 6 (interfaz y contenido: textos completos en español e inglés, buscador, filtros, retos y móvil)**.

## Uso

- **Arrastrar** gira, **rueda** o pellizco acercan.
- **Clic** selecciona; un segundo clic sobre la misma zona baja un nivel (equipo → placa → procesador → núcleo).
- **Doble clic** aísla la pieza. **Esc** vuelve un nivel.
- **Regla de estratos** (borde derecho): arrastrar hacia arriba despieza. Se maneja también con flechas, Re Pág/Av Pág, Inicio y Fin.
- **Teclas:** `1`–`4` cambian de modo (sólido, rayos X, constelación, corte) y `E` despieza o monta.
- **En corte**, el plano se mueve con el asa de la escena o con el control «Plano» de la barra inferior.
- **Taller** (`T` o botón «Taller»): desmontaje guiado en 13 pasos con herramienta, riesgo y motivo del orden. `←`/`→` recorren los pasos, `Espacio` reproduce o pausa y la barra de progreso salta a cualquier paso. «Montaje» recorre el mismo camino al revés. `Esc` sale.
- **Flujos** (botón «Flujos»; `F` enciende o apaga el de datos): datos, energía y calor en rayos X con el equipo montado, y el recorrido narrado «¿Qué pasa cuando pulso una tecla?» en seis etapas (`←`/`→`).
- **Buscador** (`/`): entiende sinónimos en los dos idiomas («memoria», «disco duro», «fan») y vuela hasta la pieza.
- **Sistemas y piezas** (columna izquierda): cada sistema filtra la escena; «Piezas y filtros» añade dificultad, «solo ampliables» y el árbol de piezas, que se recorre con flechas e Intro.
- **Aprender**: nivel de lectura (básico, intermedio, técnico) y dos retos, «Encuentra la pieza que…» y «Ordena el desmontaje».
- **Idioma** (ES/EN), **enlace** (copia una URL con pieza, modo, despiece, cámara, idioma y nivel) y **ayuda** (`?`).
- **Móvil**: el panel es una hoja inferior con tres alturas (asa: arrastrar, pulsar o flechas); la regla queda abajo a la derecha y el cajón de piezas, abajo a la izquierda.
- **Sin WebGL 2**: la página muestra todo el contenido en texto.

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
  app/        raíz de la aplicación, detección de WebGL 2 y enlace compartible (urlState.ts)
  i18n/       idioma, carga del contenido por idioma (locale.ts) y textos de interfaz (ui.ts)
  scene/      Canvas, cámara, luz de estudio, ciclorama, polvo, posprocesado y window.__lab
  devices/laptop/  dimensions.ts (única fuente de medidas), registry.ts (piezas y volúmenes),
                   cables.ts y display.ts (recorridos y capas), parts/ (board/, interior/, keyboard/), materials/
  devices/laptop/  explode.ts (capas del despiece), catalog.ts (piezas explorables), views.ts (rayos X y corte)
  devices/laptop/  steps.ts (riesgo y vistas del taller), disassembly.ts (movimientos), flows.ts (recorridos),
                   search.ts (buscador con sinónimos)
  engine/     código independiente del dispositivo: posición (PoseSystem: despiece + taller; explode.ts,
              motion.ts), flujos (Flows), apariencias
              (looks.ts), constelación, plano de corte, geometría por barrido, texturas, azar con semilla
  ui/         componentes de interfaz y cristal
  store/      estado global (Zustand)
apps/server/  Fastify: build, /api/devices, /api/devices/:slug, /api/health, CSP y caché
packages/content/  esquemas Zod, catálogo de dispositivos y data/laptop/{es,en}.json: todo el texto de piezas,
                   pasos, flujos, capas y retos, con fuentes
tests/        unit/ (Vitest) y visual/ (capturas con playwright-core)
docs/captures/  capturas de cada ronda de revisión
```

## Capturas

`node tests/visual/shoot.mjs <url> <carpeta> nombre:query:ancho:alto:azimut:polar:distancia:ambiente:tapa:objetivo:ocultar ...`

`ocultar` son prefijos de nombre separados por «+». Por ejemplo, `chassis.bottomcover` deja ver el interior desde abajo. Un duodécimo campo opcional lleva acciones del laboratorio separadas por comas: `explode=0.5,mode=rayosx,select=cpu,isolate=1,cut=0.4,hover=battery,step=3.5,dir=-1,flow=datos+calor,key=2,lang=en,level=tecnico,filter=memoria+audio,diff=facil,upgr=1,find=0,order=1` (`step` admite fracciones: a mitad de un paso). Después pueden ir acciones de interfaz: `btn=<nombre del botón>`, `type=<texto>`, `press=<tecla>` y `scroll=<px>` (desplaza el panel). La URL base no lleva `?lab`: el script lo añade. Tras cada `npm run build` hay que reiniciar el servidor, que guarda `index.html` en memoria. Con `MESHES=1` también lista las mallas más pesadas.

`node tests/visual/interact.mjs [url]` prueba la interacción con ratón y teclado reales (selección, jerarquía, aislamiento, atajos, regla, taller en ambos sentidos, flujos, buscador, niveles, idioma, filtros, árbol de piezas, retos, ayuda y enlace compartido) y falla si algo no responde o hay errores de consola.

Usa el Chromium del sistema (`CHROMIUM_PATH` para otro). Sin GPU renderiza por software: sirve para revisar la imagen, no para medir fps.

Decisiones en `DECISIONS.md` y licencias en `CREDITS.md`.
