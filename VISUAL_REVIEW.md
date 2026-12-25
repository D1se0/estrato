# Revisión visual

Brief §13. Cada ronda recorre la matriz de capturas (`node tests/visual/matrix.mjs <url> <carpeta> reducida`), responde a las siete preguntas, corrige y vuelve a fotografiar. Las capturas están en `docs/captures/f7/r1`, `r2` y `r3`, cada una con un `INDEX.md` que da las estadísticas de dibujo de cada fotograma.

**Matriz «reducida».** Todos los estados a 1440×900 en los dos ambientes: cerrado, abierto, despiece 25/50/75/100, los cuatro modos, los 13 pasos del taller y los primeros planos de CPU, RAM, SSD, ventilador, tecla y puertos. A 1920×1080, 1024×768, 390×844 y 360×800, en los dos ambientes: cerrado, abierto, despiece 100, rayos X, taller paso 6 y primer plano de la RAM. La matriz completa (`completa`, unas 290 capturas) la genera el mismo script. Aquí no se ha corrido: en esta máquina (render por software, ~50 s por fotograma) tardaría unas 4 horas por ronda.

Las siete preguntas:

1. ¿Parece un producto fotografiado o un objeto de programación?
2. ¿Hay z-fighting, sombras con bandas, bordes dentados, normales invertidas o texturas borrosas?
3. ¿Alguna pieza flota, atraviesa otra o tiene un tamaño inverosímil?
4. ¿Se lee todo el texto sobre el cristal, en el peor fondo?
5. ¿Algún panel o etiqueta tapa lo importante o se solapa?
6. ¿Se reconoce cada componente sin leer su nombre?
7. ¿Qué tres cosas haría mejor un estudio de primer nivel?

---

## Ronda 1 · `docs/captures/f7/r1`

### Equipo entero (cerrado, abierto, despiece)

| | Respuesta |
|---|---|
| 1 | Abierto: producto. Aluminio con reflejo suave, sombra de contacto y pantalla encendida. Cerrado: también, pero queda **pequeño y bajo**, con medio lienzo vacío encima, porque se encuadra con la caja del equipo abierto. |
| 2 | Sin z-fighting ni bandas a 1440×900. Los bordes, con el antialiasing del compositor, están limpios. |
| 3 | Despiece 25–100: las capas bajan en orden y ninguna atraviesa a otra (la prueba `intersections.test.ts` lo vigila). |
| 4 | Sí, en los dos ambientes: el riel y la barra tienen cristal con fondo suficiente. |
| 5 | No. El riel y la regla quedan fuera del equipo. |
| 6 | Pantalla, teclado, placa, ventiladores, tubos de calor y batería sí. Los tornillos, a esta distancia, no. |
| 7 | Encuadrar el cerrado con su propia caja; un plano de mesa con algo más de textura; profundidad de campo suave en el despiece. |

### Modos

| | Respuesta |
|---|---|
| 1 | Rayos X y corte se leen como ilustración técnica, que es lo que se busca. Constelación es un efecto. |
| 2 | Ninguno. |
| 3 | **Rayos X: el cable de la cámara sube recto por el centro de la tapa.** En los equipos reales va por el canto del panel; así parece un mástil. |
| 4 | Sí. |
| 5 | En corte, la barra con el deslizador del plano va bien. |
| 6 | En rayos X se reconocen ventiladores, teclado, batería y placa. En constelación, solo el contorno. |
| 7 | Llevar el cable de la cámara por el canto; en constelación, menos ruido en la tapa; en corte, una etiqueta de cota del plano. |

### Taller (13 pasos)

| | Respuesta |
|---|---|
| 1 | Sí: las piezas sueltas acaban en la bandeja y el equipo se ve trabajado. |
| 2 | Ninguno. |
| 3 | No. Tornillos, tarjetas y batería salen por su eje. |
| 4 | Sí. La tarjeta tiene fondo opaco suficiente. |
| 5 | **Pasos 6, 7 y 8: el plano está tan cerca que no se entiende dónde está cada cosa.** El módulo sale de cuadro enseguida, al final solo se ve un trozo de placa sin referencia, la bandeja con el tornillo queda fuera, y en el 7 parte del equipo queda debajo de la tarjeta. **Paso 2:** el equipo, ya girado, queda abajo a la izquierda, lejos del centro. |
| 6 | Sí, salvo lo anterior: en el paso 7 no se ve el SSD. |
| 7 | Encuadrar el resultado de cada paso, no solo la pieza; mostrar la bandeja en los pasos de módulos; resaltar un instante el tornillo que se suelta. |

### Primeros planos (CPU, RAM, SSD, ventilador, tecla, puertos)

| | Respuesta |
|---|---|
| 1 | CPU y ventiladores, sí. **SSD y RAM salen lavados**: con el despiece completo, las demás piezas, translúcidas, quedan entre la cámara y la pieza, y la velan. |
| 2 | El velo del punto 1 parece niebla. Por lo demás, nada. |
| 3 | No. |
| 4 | Sí. |
| 5 | **SSD: la cota «2,7 mm» cae encima de la regla de estratos.** El encuadre reservaba el panel (440 px), pero no la regla que se coloca a su izquierda. |
| 6 | CPU, RAM, ventilador y teclas sí. Los puertos son diminutos a esa distancia (la pieza abarca los dos costados). |
| 7 | Pieza elegida siempre nítida; un plano de puertos por costado; cotas que no compitan con la interfaz. |

### Correcciones tras la ronda 1

- **Cable de la cámara.** Recorre el canto del panel (`devices/laptop/display.ts`). La prueba de intersecciones sigue en verde.
- **Tapa cerrada.** Al abrir o cerrar la tapa, la cámara vuelve a encuadrar la caja real del equipo (`Explorer.tsx`, efecto de `lidAngle`). El seguimiento espera a que termine el giro de la tapa. No actúa durante la entrada, ni con una pieza elegida, ni en el taller.
- **Taller, paso 2.** El plano apunta a donde termina el equipo girado. **Pasos 6–8:** plano más abierto: equipo entero, hueco del módulo y bandeja con el tornillo (`devices/laptop/steps.ts`).
- **Pieza elegida, nítida.** Se dibuja en la cola de transparentes, detrás de las cáscaras (`onTopMaterial`, `renderOrder` 10, en `engine/looks.ts`). Las cáscaras no escriben profundidad, así que ya no pueden velarla.
- **Encuadre con panel.** Ahora reserva 540 px a la derecha: el panel más la regla.

---

## Ronda 2 · `docs/captures/f7/r2`

Ronda dirigida: 19 capturas de los estados con hallazgos en la ronda 1, más el abierto, para vigilar regresiones. Antes y después, comparando `r1/<nombre>.png` con `r2/<nombre>.png`.

| Estado | Antes (r1) | Después (r2) |
|---|---|---|
| `1440x900-clara-modo-rayosx` | Cable de la cámara recto por el centro de la tapa. | Por el canto izquierdo del panel. Se lee como parte del marco. |
| `1440x900-clara-cerrado` | Equipo abajo, con medio lienzo vacío encima. | Centrado, pero aún pequeño: la distancia sale de la esfera envolvente, que con un objeto plano sobra mucho. |
| `1440x900-clara-taller-02` | Equipo girado en una esquina. | Centrado en el hueco libre. |
| `1440x900-clara-taller-06/07/08` | Plano pegado a la placa, sin referencia. | Equipo entero, hueco del módulo y bandeja con el tornillo. |
| `1440x900-clara-cerca-ssd`, `cerca-ram` | Pieza lavada por las cáscaras de delante. | Nítida: negro del PCB, etiquetas y contactos dorados legibles. |
| `1024x768-clara-cerca-ram` | Riel + panel + regla: la RAM se montaba sobre la regla. | El riel se retira con el panel abierto por debajo de 1280 px; la RAM tiene su hueco. |
| `390x844-clara-despiece-100` | La pila se montaba sobre la regla. | Desplazada a la izquierda; la regla queda libre. |

Respuestas a las siete preguntas sobre lo nuevo:

| | Respuesta |
|---|---|
| 1 | Primeros planos: mejora clara. La pieza nítida sobre el resto esmerilado se lee como una foto de catálogo con fondo desenfocado. |
| 2 | Ninguno nuevo. Las piezas elegidas pasan a la cola de transparentes, y su orden interno lo da la profundidad, que sí escriben: sin artefactos. |
| 3 | No. |
| 4 | Sí. |
| 5 | **Nuevo, a 360×800 con pantalla táctil: la barra de modos se parte en dos filas y el botón del cajón la tapa.** Las capturas de la ronda 1 no emulaban pantalla táctil, así que no lo vieron; desde la ronda 2, `shoot.mjs` emula un teléfono por debajo de 900 px. Causa: con puntero grueso los botones miden 44 px de ancho, y siete no caben en 360 px. |
| 6 | Sí. |
| 7 | Encuadrar el cerrado de verdad (no solo centrarlo); un primer plano de puertos por costado; transición más suave al retirar el riel. |

### Correcciones tras la ronda 2

- **Cerrado.** Con la tapa cerrada y el equipo montado, la distancia se calcula con las 8 esquinas de la caja proyectadas sobre los ejes de la cámara (`boxFit` en `Explorer.tsx`), dejando libres cabecera y barra. El resto de planos generales siguen con la esfera, que coincide con la vista de inicio.
- **Barra a 360 px táctil.** Mantiene 44 px de alto y baja el ancho mínimo a 38 px por debajo de 400 px (holgado sobre los 24 px de WCAG 2.5.8). La E2E de móvil ahora corre a 360×800 con pantalla táctil y comprueba que la barra cabe en una fila.
- **Capturas fiables.** Una captura de prueba salió sin la placa ni la batería: three compila los sombreados en paralelo y no dibuja una malla hasta tener su programa. `shoot.mjs` espera ahora a que `__lab.pendingPrograms()` llegue a 0.

---

## Ronda 3 · `docs/captures/f7/r3` (matriz reducida completa, 106 capturas)

Pasada completa con la versión final: confirma lo corregido y busca regresiones en todos los tamaños y en los dos ambientes.

**Hallado a mitad de ronda y corregido.** La primera vista cerrada mostraba una losa oscura de bordes rectos bajo el equipo. La sombra de contacto se hornea una sola vez con la escena quieta, y su clave dependía del despiece, no de la tapa: si el horneado coincidía con el giro de la tapa, quedaba la sombra de la tapa abierta. Ahora se vuelve a hornear cada vez que la tapa termina de moverse (`lidRest` en `store/studio.ts`). Se paró la ronda, se corrigió y se repitió entera.

| Estado | Antes | Después (r3) |
|---|---|---|
| `1440x900-*-cerrado` | r1: abajo y pequeño. r2: centrado, pero pequeño. | Ocupa el centro libre entre riel y regla, sin losa de sombra, en los dos ambientes. |
| `360x800-*` (táctil) | r2: barra en dos filas, con el botón del cajón encima. | Una fila; la E2E lo comprueba. |
| `*-cerca-ssd`, `*-cerca-ram` | r1: lavados. | Nítidos en los cinco tamaños. |
| `390x844-*-despiece-100` | r1: la pila sobre la regla. | Regla libre. |

Las siete preguntas, sobre la matriz completa:

| | Respuesta |
|---|---|
| 1 | Producto fotografiado en sólido, despiece y taller. Rayos X y corte, ilustración técnica a propósito. Constelación sigue siendo el más «programático». |
| 2 | Ninguno a la vista en las 106 capturas: ni z-fighting, ni bandas, ni normales invertidas. Los bordes, limpios con SMAA. |
| 3 | No. Tamaños con medidas reales (las cotas de los primeros planos coinciden con la ficha). |
| 4 | Sí, en los dos ambientes. El peor caso, el panel claro sobre el cristal esmerilado de los primeros planos, conserva el contraste (axe sin incidencias en esos estados). |
| 5 | No en los estados corregidos. **Quedan dos detalles:** a 1024×768 la cota derecha de la RAM roza la regla, y en corte la tapa se sale por arriba (el corte encuadra la base a propósito). |
| 6 | Sí, salvo los puertos, diminutos cuando la pieza abarca los dos costados. |
| 7 | (a) Un plano de puertos por costado. (b) Taller, paso 6: el equipo queda algo cortado a la izquierda con este azimut. (c) Una luz de recorte más marcada en el ambiente profundo, para separar la carcasa del fondo. |

### Lo que queda débil

- **Constelación.** Efecto vistoso, pero informa poco.
- **Taller, paso 6.** Encuadre algo justo a la izquierda.
- **Matriz «completa».** Unas 290 capturas; no se ha corrido en este equipo, que tardaría unas 4 horas por ronda.

## Ronda 4 · `docs/captures/f7/r4` (puertos y llamadas en móvil)

### Puertos por canto

`ports-1440-left/right.png` y `ports-390-left/right.png`. El panel de «Puertos» tiene ahora dos botones, «Canto izquierdo» y «Canto derecho». Cada uno encuadra solo los conectores de su lado. Antes salían diminutos porque el encuadre abarcaba los dos cantos (311 mm). Las cotas y el dato «Medidas» miden el lado visible.

Cotas: en el canto derecho la de 9,9 mm se veía de punta y su etiqueta pisaba la de 4,9 mm. Ahora no se rotula una cota escorzada, y si dos etiquetas se tocan queda la de la línea más larga. Las cotas cortas de verdad se siguen rotulando, como los 0,6 mm del cristal (`cotas-1440-cristal.png`).

### Llamadas en móvil (390 × 844, teléfono emulado)

| Estado | Antes | Ahora | Triángulos |
|---|---|---|---|
| Abierto | 63 | 55 | 197 k |
| Despiece | 174 | 107 | 313 k |
| Rayos X | 143 | 112 | 287 k |
| Primer plano RAM (despiece) | — | 116 | 317 k |
| Taller, paso 6 | — | 118 | 153 k |
| Taller, paso 3 | — | 55 | 173 k |

Hoja: `movil-hoja.png`. Revisado a ojo: no se pierde ninguna pieza reconocible; lo retirado son conectores, tornillos y pestañas de pocos píxeles. En el taller se ven los tornillos del paso y la pieza que sale.

### Lo que queda débil

- **El presupuesto del posprocesado es fijo (26 llamadas).** Si cambian los efectos habrá que volver a medirlo.


## Colección · `docs/captures/coleccion`

Diálogo con los 10 dispositivos del catálogo: el portátil iluminado y 9 «próximamente» en penumbra. Capturas en español y en inglés, en ambiente oscuro (`coleccion-1440-profunda.png`, tomada antes de ensanchar el diálogo, con 4 columnas) y en móvil, a dos columnas.

Revisado a ojo:
- Las siluetas se reconocen sin texto. El filo de luz las despega del fondo; el resplandor brasa del suelo las ata al estudio.
- La etiqueta «Próximamente» no pisa ninguna silueta.
- En escritorio son dos filas de cinco.

### Lo que queda débil

- **Siluetas de la tarjeta gráfica y la placa base.** Están en perspectiva isométrica y las demás casi de frente. Se leen bien, pero el ángulo cambia.
