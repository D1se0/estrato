<p align="center">
  <a href="https://d1se0.github.io/estrato/"><img src="docs/readme/banner.jpg" alt="Estrato: atlas 3D de hardware. Un portátil montado junto a su despiece por capas." width="100%"></a>
</p>

<p align="center">
  <a href="https://d1se0.github.io/estrato/"><img alt="Abrir la demo" src="https://img.shields.io/badge/demo-abrir%20en%20el%20navegador-E07A4F?style=for-the-badge"></a>
  <a href="https://github.com/D1se0/estrato/actions/workflows/pages.yml"><img alt="Publicación en GitHub Pages" src="https://github.com/D1se0/estrato/actions/workflows/pages.yml/badge.svg"></a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61DAFB">
  <img alt="three.js r187" src="https://img.shields.io/badge/three.js-r187-000000?logo=threedotjs&logoColor=white">
  <img alt="React Three Fiber 9" src="https://img.shields.io/badge/R3F-9-111111">
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="WebGL 2" src="https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=white">
  <img alt="WCAG 2.2 AA" src="https://img.shields.io/badge/accesibilidad-WCAG%202.2%20AA-2E7D32">
  <img alt="Español e inglés" src="https://img.shields.io/badge/idiomas-ES%20%C2%B7%20EN-555555">
</p>

<p align="center">
  <b>Explora, desmonta y entiende un portátil por dentro, pieza a pieza.</b><br>
  Un atlas interactivo en 3D que se recorre como un libro de anatomía: de la carcasa al último tornillo.
</p>

<p align="center">
  <a href="#-qué-puedes-hacer">Qué puedes hacer</a> ·
  <a href="#-controles">Controles</a> ·
  <a href="#-próximamente">Próximamente</a> ·
  <a href="#-arranque-rápido">Arranque</a> ·
  <a href="#-arquitectura">Arquitectura</a> ·
  <a href="#-calidad">Calidad</a>
</p>

---

## ✦ Qué es

**Estrato** es un modelo 3D de un portátil genérico de 14 pulgadas, construido pieza a pieza en el navegador: sin
modelos descargados, sin marcas y sin cuentas. Cada pieza se puede seleccionar, aislar y medir, y viene con su ficha:
qué es, para qué sirve, una analogía, datos técnicos y si se puede sustituir. Todo está en tres niveles de lectura y
en dos idiomas.

<table>
  <tr>
    <td align="center"><b>33</b><br><sub>piezas explorables</sub></td>
    <td align="center"><b>10</b><br><sub>sistemas</sub></td>
    <td align="center"><b>13</b><br><sub>pasos de taller</sub></td>
    <td align="center"><b>4</b><br><sub>modos de visión</sub></td>
    <td align="center"><b>3</b><br><sub>niveles de lectura</sub></td>
    <td align="center"><b>2</b><br><sub>idiomas</sub></td>
  </tr>
</table>

> [!TIP]
> **Pruébalo ya:** **[d1se0.github.io/estrato](https://d1se0.github.io/estrato/)**. Necesita un navegador con WebGL 2.
> Sin él, la página muestra todo el contenido en texto.

## ✦ Qué puedes hacer

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/despiece.jpg" alt="Despiece completo del portátil en capas, en ambiente oscuro">
      <h3>Despiece por estratos</h3>
      La regla del borde derecho separa el equipo en capas: tapa, pantalla, teclado, placa, refrigeración, batería y
      base. Es reversible y se puede interrumpir a mitad.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/rayosx.jpg" alt="Modo rayos X: carcasa translúcida y el interior a la vista">
      <h3>Rayos X, corte y constelación</h3>
      Cuatro modos de visión: sólido, una cáscara translúcida que deja ver el interior, un plano de corte que se
      desliza y una constelación de puntos.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/pieza.jpg" alt="Primer plano de la memoria RAM con cotas y su ficha">
      <h3>Fichas de pieza con medidas reales</h3>
      Al hacer clic se entra en la jerarquía (equipo → placa → procesador). Las cotas se miden sobre la propia
      escena, y cada pieza dice si es sustituible y en qué paso del taller se alcanza.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/taller.jpg" alt="Taller guiado, paso 6: extraer la RAM">
      <h3>Taller guiado en 13 pasos</h3>
      Un desmontaje paso a paso, con la herramienta, el riesgo y el motivo del orden. Se reproduce solo o se
      recorre con las flechas, y «Montaje» hace el mismo camino al revés.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/flujo-calor.jpg" alt="Flujo de calor desde el procesador hasta los ventiladores">
      <h3>Flujos de datos, energía y calor</h3>
      Partículas que recorren el equipo montado: cómo llega la corriente, por dónde viajan los datos y cómo sale
      el calor por los ventiladores.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/tecla.jpg" alt="Recorrido narrado: qué pasa cuando pulso una tecla">
      <h3>«¿Qué pasa cuando pulso una tecla?»</h3>
      Un recorrido narrado en seis etapas: la cúpula de goma que cede bajo el dedo, la matriz del teclado, la CPU, la GPU y,
      por fin, la imagen en la pantalla.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/corte.jpg" alt="Modo corte: plano que secciona el portátil">
      <h3>Corte</h3>
      Un plano secciona el equipo y deja ver el grosor de cada capa. Se mueve con el asa o con el control de la
      barra.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/puertos.jpg" alt="Primer plano de los puertos del canto izquierdo con cotas">
      <h3>Primeros planos</h3>
      Procesador, RAM, SSD, ventiladores, teclas y puertos. Los puertos se ven canto por canto, cada uno con sus
      cotas.
    </td>
  </tr>
</table>

Además:

- **Buscador con sinónimos** en los dos idiomas: «memoria», «disco duro», «fan».
- **Filtros** por sistema, dificultad y «solo ampliables», con un árbol de piezas que se recorre con el teclado.
- **Dos retos:** «Encuentra la pieza que…» y «Ordena el desmontaje».
- **Enlaces compartibles** que guardan la pieza, el modo, el despiece, la cámara, el idioma y el nivel.
- **Dos ambientes de estudio**, claro y profundo.
- **Sonido opcional**, sintetizado en el navegador.
- **Calidad adaptativa:** si el equipo no llega a 30 fps, la escena se simplifica sola.

### En el móvil

<p align="center"><img src="docs/readme/movil.jpg" alt="Cuatro pantallas de móvil: explorar, despiece, ficha de pieza y taller" width="100%"></p>

El panel se convierte en una hoja inferior con tres alturas, la regla baja a una esquina y todo lo pulsable mide al
menos 44 px. En el móvil la escena se dibuja con menos de 120 llamadas por fotograma, incluso con el interior a la
vista.

## ✦ Controles

| Acción | Ratón / táctil | Teclado |
|---|---|---|
| Girar · acercar | arrastrar · rueda o pellizco | — |
| Seleccionar · bajar un nivel | clic · segundo clic en la misma zona | árbol de piezas: flechas e `Intro` |
| Aislar la pieza | doble clic | — |
| Volver un nivel | — | `Esc` |
| Despiezar · montar | regla de estratos (borde derecho) | `E` · flechas, `RePág`/`AvPág`, `Inicio`/`Fin` en la regla |
| Modo de visión | barra inferior | `1` sólido · `2` rayos X · `3` constelación · `4` corte |
| Taller | botón «Taller» | `T` · `←`/`→` pasos · `Espacio` reproducir |
| Flujos | botón «Flujos» | `F` (datos) |
| Buscar | lupa | `/` |
| Ayuda y atajos | `?` en la cabecera | `?` |

<details>
<summary><b>Más detalles de uso</b></summary>

- **Entrada:** la primera visita de cada sesión empieza con una secuencia de 3,6 s (partículas → sólido → tapa →
  pantalla). Se salta con cualquier tecla, un clic o «Saltar la entrada». No aparece con movimiento reducido ni al
  abrir un enlace compartido.
- **Corte:** el plano se mueve con el asa de la escena o con el control «Plano» de la barra inferior.
- **Taller:** la barra de progreso salta a cualquier paso; «Montaje» recorre el camino al revés.
- **Flujos:** datos, energía y calor se ven en rayos X con el equipo montado. El recorrido de la tecla tiene seis
  etapas, que se recorren con `←`/`→`.
- **Aprender:** el nivel de lectura (básico, intermedio, técnico) y los dos retos.
- **Cabecera:** idioma (ES/EN), copiar el enlace y ayuda (`?`).
- **Móvil:** la hoja se arrastra, se pulsa o se mueve con flechas desde el asa. La regla queda abajo a la derecha y el
  cajón de piezas, abajo a la izquierda.

#### Parámetros de URL

| Parámetro | Efecto |
|---|---|
| `pieza`, `modo`, `despiece`, `camara`, `lang`, `nivel` | estado compartido (los escribe el botón de enlace) |
| `intro=0` / `intro=1` / `intro=pausa` | sin entrada / entrada forzada / preparada sin arrancar (capturas) |
| `calidad=0…4` | fija la calidad: 0 completa, 1 DPR 1, 2 sin oclusión, 3 sin partículas, 4 sin sombras |
| `optim=0` | desactiva la fusión estática de mallas y la retirada por tamaño en pantalla (para comparar) |
| `lab` | expone `window.__lab` (pruebas): sin entrada y calidad fija en 0 |

</details>

## ✦ Próximamente

<p align="center"><img src="docs/readme/coleccion.jpg" alt="Colección del atlas: el portátil iluminado y once dispositivos en penumbra marcados como próximamente" width="100%"></p>

El portátil es la ficha **01** de una colección que irá creciendo. Cada dispositivo se construirá igual: modelo propio,
despiece, taller guiado y textos en tres niveles. La colección se abre desde el subtítulo de la cabecera.

| Nº | Dispositivo | Lo que esconde |
|---|---|---|
| 01 | **Portátil de 14 pulgadas** · *disponible* | Placa base, refrigeración, taller en 13 pasos |
| 02 | Teléfono móvil | Placa en sándwich, batería de bolsa, módulo de cámaras |
| 03 | Torre de sobremesa | Fuente de alimentación, flujo de aire, cableado |
| 04 | Tarjeta gráfica | Chip gráfico y memoria, fases de alimentación, disipador |
| 05 | Placa base | Zócalo, ranuras de memoria y PCIe, capas de la placa |
| 06 | Tableta | Pantalla laminada, celdas en paralelo, disipación pasiva |
| 07 | Consola portátil | Joysticks magnéticos, ventilador centrífugo, gatillos con muelle |
| 08 | Consola de sobremesa | Procesador y gráfica en un chip, metal líquido, gran ventilador |
| 09 | Monitor | Retroiluminación, panel de cristal líquido, placa controladora |
| 10 | Reloj inteligente | Sensor de pulso óptico, carga inductiva, juntas estancas |
| 11 | Auriculares inalámbricos | Microbatería, antena y radio, estuche cargador |
| 12 | Router Wi‑Fi | Antenas, radios de 2,4 y 5 GHz, conmutador de red |

## ✦ Arranque rápido

Requiere **Node.js 22** o superior.

```bash
git clone https://github.com/D1se0/estrato.git
cd estrato
npm install
npm run dev                    # desarrollo en http://localhost:5173
```

| Comando | Qué hace |
|---|---|
| `npm run build && npm start` | producción con el servidor propio en `http://127.0.0.1:4173` (`PORT`/`HOST` configurables) |
| `npm run check` | tipos + lint + pruebas unitarias |
| `npm test` | pruebas unitarias (Vitest) |
| `npm run typecheck` · `npm run lint` | tipos (TypeScript) · lint (oxlint, reglas en `.oxlintrc.json`) |
| `npm run e2e` | pruebas E2E contra `http://localhost:4173` (`BROWSER=firefox\|webkit` para otros navegadores) |

### Publicar en GitHub Pages

La web es estática: el contenido va empaquetado y no llama a `/api`. El flujo
[`.github/workflows/pages.yml`](.github/workflows/pages.yml) construye y publica con cada envío a `main`, después de
pasar tipos, lint y pruebas. En el repositorio, activa *Settings → Pages → Source: GitHub Actions*.

- El sitio vive en `https://<usuario>.github.io/<repo>/`: el flujo pasa `BASE_PATH=/<repo>/` a Vite. En local, sin
  esa variable, la base es `/`.
- Para probarlo como en Pages: `BASE_PATH=/estrato/ npm run build -w @estrato/web`, y sirve `apps/web/dist` bajo
  `/estrato/`.
- En Pages no están las cabeceras de seguridad del servidor propio (CSP y demás). Para tenerlas:
  `npm run build && npm start`.

## ✦ Arquitectura

```mermaid
flowchart LR
  subgraph content["packages/content"]
    schema["Esquemas Zod"]
    catalog["Catálogo de dispositivos"]
    data["Textos es · en<br/>piezas, pasos, flujos, retos"]
  end
  subgraph web["apps/web · React + R3F"]
    device["devices/laptop<br/>medidas, piezas, despiece, taller"]
    engine["engine<br/>independiente del dispositivo"]
    scene["scene<br/>cámara, luz, posprocesado"]
    ui["ui + store<br/>paneles, Zustand"]
  end
  server["apps/server<br/>Fastify: API, CSP, caché"]
  pages["GitHub Pages<br/>web estática"]
  content --> web
  content --> server
  device --> scene
  engine --> scene
  scene --> ui
  web --> pages
  web --> server
```

- **`engine/`** no conoce el portátil: recibe capas, recorridos, piezas y matrices. `grep -r devices/ apps/web/src/engine`
  no debe devolver nada.
- **`devices/laptop/dimensions.ts`** es la única fuente de medidas: todo en milímetros, en un solo sitio.
- **El texto** de piezas, pasos, flujos y retos vive en `packages/content`, validado con Zod y con sus fuentes.

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, Tailwind CSS 4, Zustand |
| 3D | three.js r187, React Three Fiber 9, drei, postprocesado (N8AO, SMAA, contorno) |
| Construcción | Vite 8, TypeScript 7, npm workspaces |
| Servidor | Fastify 5, Zod 4 |
| Pruebas | Vitest, playwright-core, axe-core |

<details>
<summary><b>Estructura del repositorio</b></summary>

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

</details>

<details>
<summary><b>Añadir un dispositivo</b></summary>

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

</details>

## ✦ Calidad

**Rendimiento.** Hay presupuestos fijos y se miden en cada ronda de capturas:

| | Llamadas por fotograma | Triángulos | Medido |
|---|---|---|---|
| Escritorio | ≤ 250 | ≤ 1,2 M | máximo 199 llamadas y 417 k triángulos en 106 capturas |
| Móvil | ≤ 120 | ≤ 350 k | 55–118 llamadas y hasta 318 k triángulos en un teléfono emulado de 390 px |

**Accesibilidad.**
- axe (WCAG 2.2 AA) pasa sin incidencias graves en 11 estados de la interfaz, en claro, en oscuro y en móvil.
- Toda la experiencia se recorre con el teclado, con el foco siempre visible.
- Se respeta el movimiento reducido.
- Sin WebGL 2 queda una versión solo de texto.

**Pruebas.**
- 56 unitarias: contenido, intersecciones entre piezas, buscador y API.
- Una E2E con 36 comprobaciones, 11 de ellas de axe: entrada, clics rápidos, taller en ambos sentidos, solo
  teclado y pérdida del contexto WebGL.
- 43 comprobaciones de interacción con ratón y teclado reales.

**Principios.**
- Sin bases de datos, cuentas ni rastreo.
- Tipografías autoalojadas: Schibsted Grotesk y Martian Mono.
- Sin marcas ni recursos de terceros sin licencia.
- Ningún botón muerto ni texto de relleno.

<details>
<summary><b>Herramientas de captura y pruebas</b></summary>

`node tests/visual/shoot.mjs <url> <carpeta> nombre:query:ancho:alto:azimut:polar:distancia:ambiente:tapa:objetivo:ocultar ...`

`ocultar` son prefijos de nombre separados por «+». Por ejemplo, `chassis.bottomcover` deja ver el interior desde abajo. Un duodécimo campo opcional lleva acciones del laboratorio separadas por comas: `explode=0.5,mode=rayosx,select=cpu,isolate=1,cut=0.4,hover=battery,step=3.5,dir=-1,flow=datos+calor,key=2,lang=en,level=tecnico,filter=memoria+audio,diff=facil,upgr=1,find=0,order=1` (`step` admite fracciones: a mitad de un paso). Después pueden ir acciones de interfaz: `btn=<nombre del botón>`, `type=<texto>`, `press=<tecla>` y `scroll=<px>` (desplaza el panel). La URL base no lleva `?lab`: el script lo añade. Tras cada `npm run build` hay que reiniciar el servidor, que guarda `index.html` en memoria. Con `MESHES=1` también lista las mallas más pesadas.

`node tests/visual/matrix.mjs <url> <carpeta> [reducida|completa]` hace la matriz del brief §13 (cinco tamaños, dos ambientes, cerrado, abierto, despiece, modos, 13 pasos y primeros planos) y deja un índice con las estadísticas de cada fotograma. `node tests/visual/intro.mjs <url> <carpeta>` fotografía los cuatro momentos de la entrada.

`node tests/e2e/e2e.mjs [url]` cubre la entrada y su salto, los clics rápidos en mitad de una animación, el taller completo en ambos sentidos, el ambiente, axe (WCAG 2.2 AA) en ocho estados, el recorrido solo con teclado y la pérdida del contexto WebGL. Firefox y WebKit se instalan con `npx playwright-core install firefox webkit`; WebKit necesita además librerías del sistema (`sudo npx playwright-core install-deps webkit`).

`node tests/visual/interact.mjs [url]` prueba la interacción con ratón y teclado reales (selección, jerarquía, aislamiento, atajos, regla, taller en ambos sentidos, flujos, buscador, niveles, idioma, filtros, árbol de piezas, retos, ayuda y enlace compartido) y falla si algo no responde o hay errores de consola.

Usa el Chromium del sistema (`CHROMIUM_PATH` para otro). Sin GPU renderiza por software: sirve para revisar la imagen, no para medir fps.

</details>

## ✦ Documentación

| Documento | Contenido |
|---|---|
| [`DECISIONS.md`](DECISIONS.md) | decisiones de diseño y técnicas, con sus datos |
| [`VISUAL_REVIEW.md`](VISUAL_REVIEW.md) | rondas de revisión visual, con capturas y puntos débiles |
| [`CREDITS.md`](CREDITS.md) | licencias de tipografías y dependencias |
| [`docs/BRIEF.md`](docs/BRIEF.md) | el encargo original, por fases |
| [`docs/captures/`](docs/captures) | capturas de cada ronda |

---

<p align="center"><sub>Estrato · atlas 3D de hardware · un proyecto de <a href="https://github.com/D1se0">D1se0</a></sub></p>
