# Decisiones

Detalles menores decididos durante el desarrollo. Cada entrada: qué, por qué y alternativa descartada.

## Fase 1 · Cimientos

- **three 0.187.0 en lugar de 0.188.** `postprocessing` 6.39.6 (la última 6.x) declara `three >=0.168 <0.188` como dependencia *peer*. Se usa la última versión de three compatible (y `@types/three` 0.187.0). El resto del stack está en las versiones pedidas: React 19.3.1, TypeScript 7.1.2, Vite 8.4.5, R3F 9.8.2, drei 10.7.9, @react-three/postprocessing 3.2.2, Zustand 5.1.1, Tailwind 4.3.5, Fastify 5.12.10, Zod 4.6.7, Vitest 5.1.2 y playwright-core 1.66.1.
- **Monorepo con *workspaces* de npm** (`apps/web`, `apps/server`, `packages/content`). `@estrato/content` expone la condición `source`, así que web y pruebas consumen el TypeScript sin compilar; el servidor usa `dist`.
- **Tipografías: Schibsted Grotesk (variable) + Martian Mono.** Schibsted Grotesk es una grotesca de diario con terminaciones cortadas y una «g» de doble piso. Tiene carácter sin resultar estridente y su peso variable permite ajustes finos (520, 620, 640). Martian Mono, de proporciones anchas y cuadradas, encaja con cotas y datos técnicos de plano. Se descartan Inter, Space Grotesk y JetBrains Mono por ser la elección automática de siempre. Ambas tienen licencia OFL 1.1 y se sirven desde el propio proyecto.
- **Mapeo tonal ACES Filmic.** Se compararon capturas con AgX (`docs/captures/f1-r2/home-agx.png` frente a `home-aces.png`). AgX aplana el aluminio y apaga los brillos de los biseles; ACES da cantos más nítidos y un gradiente más metálico en la tapa. `?tm=agx` permite volver a comparar.
- **El ciclorama se precompensa con la inversa de ACES.** El fondo es geometría de la escena y pasa por el mapeo tonal, que lo oscurecía (Ceniza profunda casi negro). Como los grises son neutros y las matrices ACES suman 1 por fila, la curva se invierte por canal (bisección) y el fondo final coincide con la paleta.
- **Geometría de carcasa por barrido de perfil** (`engine/geometry/sweptSlab.ts`), no `ExtrudeGeometry`: permite cantos asimétricos, como el chaflán inferior que afina la silueta y el radio pequeño arriba. Una prueba unitaria verifica que todas las caras miran hacia fuera.
- **Grano del aluminio procedural**: un mapa de normales y rugosidad de 512 px con semilla fija, a 40 mm por tesela. La primera versión mezclaba ruido de baja frecuencia dentro de la tesela y aparecía un patrón repetido de aspecto textil (`f1-r0`); se eliminó.
- **Capa de clearcoat 0,12 en el aluminio**, como capa de óxido del anodizado: un segundo lóbulo especular muy leve. La rugosidad base sigue en 0,38.
- **Cámara de 24° de FOV vertical** (≈57 mm equivalente). La distancia inicial se ajusta al aspecto para que el objeto quepa también en pantallas verticales.
- **`frameloop="demand"`.** El polvo ambiental solo se mueve cuando hay fotogramas (interacción o transición), así que en reposo queda quieto. Se acepta: el polvo debe ser casi imperceptible y el ahorro en reposo pesa más.
- **CSP estricta** (`font-src 'self'`): Vite no incrusta tipografías como `data:`. Las rutas inexistentes en `/assets/` y `/api/` devuelven 404, no la SPA.
- **Sin transición CSS del color del `body`** al cambiar de ambiente: en Chromium sin interfaz se quedaba a medias y recalcula los estilos de todo el árbol. La luz 3D sí se interpola.

## Fase 2 · Exterior

- **Composición de la base.** La carcasa superior incluye las paredes (con el chaflán inferior) y la cubierta. La tapa inferior es una placa plana encajada entre las paredes, con una junta visible de 0,25 mm. La tabla 4.3 da para la carcasa superior el rango Y 10–11,5, que corresponde a la cubierta; las paredes bajan hasta Y=0.
- **Eje de la bisagra en Z=−108, Y=14,3** (el brief dice Z=−104, Y=11,5). La tapa tiene el canto en semicírculo de radio 2,5 mm (la mitad de su grosor), centrado en el eje, así que gira sobre sí misma sin invadir la base en ningún ángulo. Con el eje del brief, el borde trasero de la tapa entraba unos 6 mm en la base al abrirla. Las bisagras internas (fase 3) siguen en ±62 mm y dentro del rango Y 7–13. Una prueba verifica la geometría.
- **Teclado en pozo único** (no un orificio por tecla): las teclas se ven sobre un fondo oscuro retroiluminado. Así se evita imitar un modelo reconocible.
- **Distribución ISO española completa**: 80 teclas con Ñ, Ç, «< >», Intro en L de dos filas, flechas en T invertida y Alt Gr con sus terceros símbolos. Los iconos (retroceso, Mayús, tabulador, Intro, flechas, volumen, brillo, encendido) se dibujan como trazados y no como glifos, para no depender de que la fuente los tenga. La tecla «sistema» lleva un rombo genérico, sin marca.
- **Leyendas por atlas e instancia.** Un único lienzo con todas las leyendas, cada celda con la proporción de su tecla, y un atributo por instancia con su rectángulo UV. Hay una malla instanciada por tamaño de tecla (11 grupos).
- **Puertos con aberturas reales por CSG** (three-bvh-csg 0.0.19), en dos pasadas: primero los prismas pasantes y después los troncos del chaflán. En una sola pasada, la clasificación por paridad anulaba los volúmenes que se solapaban y la abertura no se perforaba (`docs/captures/f2-r1/portsL.png`).
- **Jack de audio de Ø 4,6 mm** (no 5,6): con 5,6 y el chaflán invadía el tramo curvo del canto inferior. Lo detectó la prueba de aberturas.
- **Junta de espuma oscura** bajo el perímetro de la tapa inferior, metida en la rendija. La luz ambiental no tiene oclusión y la cara interior de la pared se veía iluminada a través de la junta, como trazos blancos (`f2-r3`).
- **Cubierta solapada 0,3 mm dentro de la pared** para que su bisel quede oculto y su cara superior empiece justo donde termina la corona de la pared, sin superponerse. Así se elimina el z-fighting del canto (`f2-r1`).
- **Estudio ampliado.** Hay un panel frontal ancho y un rebote del suelo más fuerte: sin ellos, la trasera de la tapa y la base vista desde abajo se veían casi negras.
- **Órbita hasta 165° de inclinación**, para poder ver la base por debajo. El objeto flota y el desmontaje empieza girándolo.
- **`PCFShadowMap`**: three 0.187 retiró `PCFSoftShadowMap`. La suavidad la da `shadow.radius`.
- **Aviso `THREE.Clock` deprecado**: procede de @react-three/fiber 9.8 y no de este código. El script de capturas lo filtra de forma explícita; cualquier otro aviso o error cuenta.
- **Animación de la tapa con GSAP** (`power3.inOut`, 0,6–1,2 s según el recorrido), siempre desde el ángulo actual, así que se puede invertir a mitad. Con movimiento reducido es instantánea.

## Fase 3 · Interior

- **El reparto interior es un registro de datos** (`devices/laptop/registry.ts`): cada pieza tiene identificador, sistema, padre y cajas ocupadas. La prueba `tests/unit/intersections.test.ts` comprueba que ningún par se solapa, salvo:
  - pieza y padre directo;
  - los contactos declarados en `INTENDED_CONTACTS` (cada cable con sus conectores).

  También comprueba que todo cabe dentro de la carcasa y de la cavidad de la tapa. La geometría 3D lee las mismas medidas. Los componentes de la placa (SMD) no van en el registro: se colocan respetando zonas prohibidas (`keepouts`) que reservan el sitio de los chips, zócalos, tornillos y puertos.
- **Ajustes a la tabla 4.3**, todos por choques que detectó la prueba o por coherencia mecánica:
  - **Tornillos de la tapa inferior:** pasan de 10 a 8 y se recolocan. Cada uno rosca en una torreta que baja de la cubierta (Y 1–10), y solo cabe donde una columna completa queda libre: esquinas, hueco trasero central entre los tubos de calor y franja delantera a los lados del panel táctil. Los de la tabla caían sobre las aletas, la batería y los altavoces.
  - **Altavoces:** 16 × 72 en Z=58 (no 16 × 78 en Z=62), para dejar sitio a los tornillos delanteros de las esquinas. La rejilla se acorta a la par.
  - **Batería** centrada en Z=60.
  - **Brazos de la placa:** terminan en X=±145,4 (no ±148). Los puertos van montados en el borde de la placa, no la atraviesan.
  - **Aletas:** 52 × 8 centradas en X=±104,25 (no 60 × 8 en ±108), alineadas con la boca de salida real de la voluta.
- **Ventiladores:**
  - Soplador centrífugo con voluta en espiral (r 24 → 29,5) y conducto de salida hacia las aletas.
  - Rodete de 47 aspas curvadas hacia atrás, con anillo de refuerzo en las puntas.
  - Placa inferior con tres radios que sujetan el motor y boca alineada con la rejilla de la tapa inferior.
  - El ventilador izquierdo es el reflejo del derecho: escala −1 en X, que three.js resuelve invirtiendo el orden de las caras.
- **Anclajes («nada flota»):**
  - Cada ventilador lleva una orejeta atornillada a una columna de la carcasa, en la esquina libre junto a la lengüeta. Más columnas habrían invadido el conducto de aire o la zona del teclado.
  - La batería tiene cuatro orejetas laterales.
  - Los altavoces van sobre pasadores con arandela de goma.
  - Las placas frías se sujetan con cuatro tornillos con muelle por chip.
  - La placa base lleva cuatro tornillos a torretas de la carcasa.
  - Un nervio del reposamanos se movió de X=140 a X=114 para dejar sitio a los pasadores de los altavoces.
- **Bisagras:** el brazo de cada bisagra sube por una ranura de 6,6 × 1,8 mm recortada en la cubierta, que queda bajo el canto de la tapa. El barril de fricción está en el eje y su forma no cambia al girar, así que se dibuja en el sistema de la base. Queda dentro del canto trasero de la tapa, que es macizo. Es la única intersección entre los sistemas base y tapa, y se acepta: es el alojamiento real del barril.
- **Tapa hueca:** la carcasa de la tapa pasa a ser una bandeja con pared interior retranqueada 3,6 mm y fondo en Y=1,7. Dentro van, de delante atrás:
  - LCD con su repisa de 2,5 mm para las tiras COF del driver;
  - difusor;
  - lámina prismática;
  - guía de luz con patrón de puntos más denso lejos de los LED;
  - tira LED en el canto inferior;
  - reflector;
  - bastidor de chapa.

  En la barbilla están la placa de fuente con el conector eDP, las antenas (FPC con pista de cobre en meandro) y las hojas de bisagra. Las capas tienen espesores realistas y se separan en la fase 4.
- **Cable de pantalla por la bisagra:** la cinta eDP sale de J2 (cara superior de la placa), baja hasta la ranura trasera y continúa en la tapa desde el eje. Son dos tramos, uno por sistema, porque un solo tramo se deformaría al girar la tapa. Los coaxiales de antena siguen el mismo camino.
- **Pila del teclado:**
  - placa base de chapa (Y 7,2–7,5);
  - membrana (7,5–7,8): es el fondo retroiluminado visible entre teclas, ahora 1,2 mm más hondo que en la fase 2;
  - cúpula de goma y tijera por tecla, instanciadas;
  - estabilizadores de alambre en las teclas de 2u o más.
- **Componentes de la placa en grupos coherentes:**
  - anillos dobles de condensadores alrededor de CPU, GPU y cada VRAM;
  - cinco fases de CPU (bobina y pareja de MOSFET) con su controlador PWM;
  - tres fases de GPU;
  - franja delantera de E/S (controlador integrado, BIOS, códec, cargador con sus bobinas, retimers USB) con sus pasivos alrededor;
  - bancos de desacoplo en filas.

  La serigrafía de la cara inferior está reflejada en vertical para leerse derecha desde abajo, con el frente del equipo arriba. Las etiquetas son planos que miran hacia −Y y se leen igual.
- **Materiales del interior según la tabla 4.5:**

  | Material | Color | Metal | Rugosidad | Otros |
  |---|---|---|---|---|
  | PCB | #26292B | — | 0,55 | clearcoat 0,3 |
  | Silicio | — | 0,9 | 0,08 | iridiscencia 0,25 |
  | Cobre | #B87B5A | — | 0,28 | grano cepillado |
  | Dorado | #C9A86A | — | — | solo pads, dedos y pines |
  | Plásticos internos (grafito) | #3A3C3F | — | — | — |

  El sustrato de los encapsulados es pizarra (#323944) para que no se confunda con la placa.
- **Rendimiento: el interior solo se dibuja cuando algo lo deja a la vista.** Con el equipo montado está oculto por completo, así que la vista principal sigue en 81 llamadas y unos 237k triángulos, como en la fase 2. El interior se activa con `studio.interior` (de momento, al ocultar carcasa desde `__lab.hide`; en la fase 4, despiece y rayos X). Con la tapa inferior retirada se miden 199 llamadas y 299k triángulos, dentro del presupuesto de escritorio (≤ 250 y ≤ 1,2 M). Para llegar ahí se fusionaron las mallas que comparten material dentro de cada pieza y se quitó la proyección de sombras a las piezas pequeñas del interior. Antes eran 271 llamadas.
- **Laboratorio:** `__lab.hide(prefijos)` y `__lab.show()`. El script de capturas acepta un undécimo campo con los prefijos que ocultar, separados por «+».
