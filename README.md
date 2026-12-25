# Estrato · Atlas 3D de hardware

Explora, desmonta y entiende un portátil por dentro. Estado actual: **fase 7 (pulido: entrada, rendimiento adaptativo, sonido opcional, accesibilidad, pruebas E2E y revisión visual)**.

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
- **Entrada**: la primera visita de cada sesión empieza con una secuencia de 3,6 s (partículas → sólido → tapa → pantalla). Se salta con cualquier tecla, un clic o «Saltar la entrada». No aparece con movimiento reducido ni al abrir un enlace compartido.
- **Sonido** (botón del altavoz, apagado por defecto): clics de tornillo, clip y conector en el taller, sintetizados en el navegador.

### Parámetros de URL

| Parámetro | Efecto |
|---|---|
| `pieza`, `modo`, `despiece`, `camara`, `lang`, `nivel` | estado compartido (los escribe el botón de enlace) |
| `intro=0` / `intro=1` / `intro=pausa` | sin entrada / entrada forzada / preparada sin arrancar (capturas) |
| `calidad=0…4` | fija la calidad: 0 completa, 1 DPR 1, 2 sin oclusión, 3 sin partículas, 4 sin sombras |
| `optim=0` | desactiva la fusión estática de mallas y la retirada por tamaño en pantalla (para comparar) |
| `lab` | expone `window.__lab` (pruebas): sin entrada y calidad fija en 0 |

## Arranque

```bash
npm install
npm run dev        # web en http://localhost:5173 (la API se sirve con el servidor de producción)
npm run build && npm start   # producción en http://127.0.0.1:4173 (PORT/HOST configurables)
npm test           # pruebas unitarias (Vitest)
npm run typecheck
npm run lint       # oxlint (reglas en .oxlintrc.json)
npm run check      # tipos + lint + unitarias
npm run e2e        # pruebas E2E contra http://localhost:4173 (BROWSER=firefox|webkit para otros navegadores)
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
tests/        unit/ (Vitest), e2e/ (playwright-core, tres navegadores) y visual/ (capturas, matriz, entrada)
docs/captures/  capturas de cada ronda de revisión
```

## Publicar en GitHub Pages

La web es estática: el contenido va empaquetado y no llama a `/api`. El flujo `.github/workflows/pages.yml`
construye y publica con cada envío a `main`, tras pasar tipos, lint y pruebas. En el repositorio, activa
*Settings → Pages → Source: GitHub Actions*.

- El sitio vive en `https://<usuario>.github.io/<repo>/`. El flujo pasa `BASE_PATH=/<repo>/` a Vite. En local, sin
  esa variable, la base es `/`.
- Para probarlo como en Pages: `BASE_PATH=/estrato/ npm run build -w @estrato/web`, y sirve `apps/web/dist` bajo
  `/estrato/`.
- En Pages no están las cabeceras de seguridad del servidor propio (CSP y demás); para eso,
  `npm run build && npm start`.

## Añadir un dispositivo

El motor (`apps/web/src/engine/`) no conoce el portátil: recibe capas, recorridos, piezas y matrices. Lo comprueba
`grep -r devices/ apps/web/src/engine`, que no debe devolver nada. Un dispositivo nuevo, por ejemplo una tarjeta
gráfica, se añade así:

1. **Catálogo.** En `packages/content/src/catalog.ts`, pasa su entrada de `en-preparacion` a `disponible` y pon
   `partCount`. La API (`/api/devices`) y la colección del atlas lo leen de ahí. La colección se abre desde el subtítulo
   de la cabecera, el dispositivo del carril o el menú «más» en móvil. Hoy anuncia 11 dispositivos «próximamente»:
   móvil, torre de sobremesa, tarjeta gráfica, placa base, tableta, consola portátil, consola de sobremesa, monitor,
   reloj, auriculares y router.
   Cada uno tiene ya su nombre, su frase, lo que esconde (`highlights`) y su silueta (`ui/DeviceSilhouette.tsx`).
   Para añadir otro a la lista, amplía `deviceKind` en el esquema y dibuja su silueta.
2. **Medidas.** Crea `apps/web/src/devices/<slug>/dimensions.ts`: todas las medidas en mm, en un solo sitio.
3. **Geometría.** Crea `parts/` con un archivo por pieza o subconjunto, construido con los generadores de
   `engine/geometry` (barrido de perfiles, placas). Pon los materiales en `materials/`. Cada objeto seleccionable
   lleva un `name` estable, como `cooling.fan.left`.
4. **Volúmenes.** Crea `registry.ts` con la caja de cada pieza montada. Con ella, la prueba
   `tests/unit/intersections.test.ts` vigila que nada se atraviese.
5. **Piezas.** Crea `catalog.ts` con la lista de piezas explorables (modelo de datos del brief §3: sistema,
   padre, conexiones, sustituibilidad, cámara, `reach`).
6. **Movimiento.** Crea `explode.ts` con las capas del despiece (`engine/explode.ts` las ejecuta), `steps.ts`
   y `disassembly.ts` con los pasos del taller, y `flows.ts` con los recorridos de datos, energía y calor.
7. **Contenido.** Crea `packages/content/data/<slug>/{es,en}.json` con el esquema `deviceContent`.
   `tests/unit/content.test.ts` comprueba que el texto coincide con el catálogo en los dos idiomas.
8. **Conexión con la escena.** Hoy `scene/Explorer.tsx` y los paneles de `ui/` importan directamente
   `devices/laptop/*`, porque solo hay un dispositivo. Con el segundo, esos imports pasan a un módulo
   `devices/index.ts` que elija el dispositivo según el `slug` activo, con la misma forma que exporta el portátil.
   Es el único cambio fuera del dispositivo; el motor no se toca.

## Capturas

`node tests/visual/shoot.mjs <url> <carpeta> nombre:query:ancho:alto:azimut:polar:distancia:ambiente:tapa:objetivo:ocultar ...`

`ocultar` son prefijos de nombre separados por «+». Por ejemplo, `chassis.bottomcover` deja ver el interior desde abajo. Un duodécimo campo opcional lleva acciones del laboratorio separadas por comas: `explode=0.5,mode=rayosx,select=cpu,isolate=1,cut=0.4,hover=battery,step=3.5,dir=-1,flow=datos+calor,key=2,lang=en,level=tecnico,filter=memoria+audio,diff=facil,upgr=1,find=0,order=1` (`step` admite fracciones: a mitad de un paso). Después pueden ir acciones de interfaz: `btn=<nombre del botón>`, `type=<texto>`, `press=<tecla>` y `scroll=<px>` (desplaza el panel). La URL base no lleva `?lab`: el script lo añade. Tras cada `npm run build` hay que reiniciar el servidor, que guarda `index.html` en memoria. Con `MESHES=1` también lista las mallas más pesadas.

`node tests/visual/matrix.mjs <url> <carpeta> [reducida|completa]` hace la matriz del brief §13 (cinco tamaños, dos ambientes, cerrado, abierto, despiece, modos, 13 pasos y primeros planos) y deja un índice con las estadísticas de cada fotograma. `node tests/visual/intro.mjs <url> <carpeta>` fotografía los cuatro momentos de la entrada.

`node tests/e2e/e2e.mjs [url]` cubre la entrada y su salto, los clics rápidos en mitad de una animación, el taller completo en ambos sentidos, el ambiente, axe (WCAG 2.2 AA) en ocho estados, el recorrido solo con teclado y la pérdida del contexto WebGL. Firefox y WebKit se instalan con `npx playwright-core install firefox webkit`; WebKit necesita además librerías del sistema (`sudo npx playwright-core install-deps webkit`).

`node tests/visual/interact.mjs [url]` prueba la interacción con ratón y teclado reales (selección, jerarquía, aislamiento, atajos, regla, taller en ambos sentidos, flujos, buscador, niveles, idioma, filtros, árbol de piezas, retos, ayuda y enlace compartido) y falla si algo no responde o hay errores de consola.

Usa el Chromium del sistema (`CHROMIUM_PATH` para otro). Sin GPU renderiza por software: sirve para revisar la imagen, no para medir fps.

Decisiones en `DECISIONS.md`, revisión visual en `VISUAL_REVIEW.md` y licencias en `CREDITS.md`.
