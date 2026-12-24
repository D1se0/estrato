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


## Fase 4 · Motor

- **Un único valor gobierna la posición de cada pieza.** El despiece `t` (0–1) vive fuera de React (`engine/runtime.ts`) y lo amortigua `ExplodeSystem` en cada fotograma, sin setState. Cada pieza queda en su posición de montaje más el desplazamiento de su capa. El motor no conoce el portátil: recibe capas (`devices/laptop/explode.ts`) con desplazamiento en mm y ventana `[start, end]`. Los desplazamientos se convierten al espacio local de cada padre, de modo que funcionan igual dentro de grupos escalados a mm, de la tapa girada o del ventilador reflejado.
  - La amortiguación es exponencial con velocidad máxima: se puede invertir a mitad desde el punto actual, sin saltos. La curva de cada ventana es una cúbica de entrada y salida, sin rebote.
  - La fase 5 añadirá el progreso por capa de los pasos del taller sobre este mismo sistema.
- **Capas y regla de orden.** Son los valores del brief, con dos matices:
  - El «panel» (+235 mm) se reparte en capas reales para que se lean por separado:
    | Capa | mm |
    |---|---|
    | Electrónica (placa fuente, COF, cámara y sus cables) | 272 |
    | Bastidor | 264 |
    | Reflector | 257 |
    | Guía de luz y LED | 248 |
    | Prisma | 240 |
    | Difusor | 232 |
    | LCD | 220 |
  - Los capuchones (+110) se separan de tijeras y cúpulas (+100), y estas de la placa del teclado (+90).

  Regla: si A está encima de B y se solapan en planta, A se desplaza al menos lo mismo y empieza antes o a la vez, con la misma duración. Así la distancia entre ambas nunca disminuye. `tests/unit/explode.test.ts` lo comprueba sobre el registro de volúmenes, con dos pruebas: no hay interpenetración en 400 instantes del recorrido, y ningún par apilado se acerca (lo que descarta túneles entre muestras).

  Lo que destapó la prueba:
  - La placa fuente y los cables de la tapa están doblados por detrás del bastidor: van en su propia capa, por encima.
  - Los cables de ventilador pasan sobre las antenas: se quedan enchufados en la placa y el ventilador baja sin ellos.
  - Los puertos están metidos en sus aberturas: salen primero 16 mm hacia fuera, por su propio contorno (t 0,12–0,30), y solo después sube la carcasa.
- **La tapa se cierra entre 0 y 0,12.** gsap ya no escribe en la rotación: anima la apertura deseada y el sistema de despiece la aplica multiplicada por lo que falte para cerrar. Con el equipo despiezado, el botón de tapa queda desactivado con un aviso.
- **Elevación del conjunto.** El equipo sube lo que baja la capa más baja (tornillos, −180 mm), para que nada atraviese el suelo. La sombra de contacto se recalcula mientras el despiece se mueve y se hornea al parar. Al abrirse se fragmenta sola: cada capa proyecta la suya y las altas se desvanecen con la distancia.
- **Selección por jerarquía.** El catálogo (`catalog.ts`, 34 piezas) sigue el modelo `Part` del brief: padre, sistema, objetos de escena, conexiones, sustitución, vista preferida y clave de contenido.
  - El primer clic elige el primer nivel bajo el equipo; cada clic más baja un nivel en la cadena de lo tocado (placa → procesador → núcleo).
  - El doble clic aísla la pieza del primer clic. Esc sube un nivel: aislamiento, luego pieza padre, luego nada, luego modo sólido.
  - Un arrastre de más de 5 px no cuenta como clic.
  - Seleccionar una pieza interior con el equipo montado lo despieza.
- **Medidas vivas.** Ancho, fondo y alto se miden sobre la escena (caja envolvente), no se escriben a mano. Se dibujan como cotas con testigos y remates, y el panel muestra la misma medida con el equipo quieto. Su texto se escribe en el DOM directamente, sin setState por fotograma.
- **Contornos sin pasada de profundidad.** El contorno de postprocessing dibujaba la escena entera otra vez para distinguir los bordes ocultos. Aquí ocultos y visibles llevan el mismo color, así que esa pasada se anula y el contorno solo cuesta las mallas de la pieza.
  - Al pasar el puntero: claro.
  - Seleccionada: brasa, que es el uso reservado del acento.
- **N8AO solo con lo opaco.** Con transparencias en escena, N8AO volvía a dibujar cada malla transparente. Con el vidrio esmerilado de la selección eso duplicaba las llamadas (317 frente a 186). Se fija `transparencyAware = false`. La vista principal es idéntica píxel a píxel en la escena (solo cambian la cabecera y la regla, que se rediseñaron).
- **Modos de visión.** Las apariencias se cambian por malla sin tocar los materiales originales (`engine/looks.ts`). Un material invisible no genera llamada de dibujo.
  - **Rayos X:** cáscara translúcida con bordes de Fresnel, para carcasas, cristal, capuchones, panel táctil y celdas. Las láminas paralelas a la cáscara (capas de pantalla, placa y membrana del teclado, nervios) no se dibujan: superpuestas solo añadían velo y llamadas. 172 llamadas montado.
  - **Constelación:**
    - Unos 60 000 puntos (32 000 en pantallas estrechas), muestreados de todas las superficies. El reparto sigue la raíz del área para que las piezas pequeñas se lean.
    - Cada punto se une a sus dos vecinos más cercanos de la misma pieza.
    - Los puntos se anclan al objeto animado más cercano mediante una textura de matrices: siguen al despiece sin reconstruirse.
    - Transición por campo de ruido (cada punto aparece cuando el ruido lo permite y llega desde un poco más lejos). El sólido se oculta cuando la nube cubre el 45 %.
    - El sistema de la pieza seleccionada se ilumina en brasa.
    - En Ceniza profunda la mezcla es aditiva. 14 llamadas.
  - **Corte:**
    - Plano normal a X, arrastrable con un asa en la escena o con el control de la barra.
    - Las caras cortadas se rellenan sin búfer de plantilla: el material de corte es de dos caras y pinta las caras traseras con el color del propio material, aclarado y rayado. Mirar dentro de un sólido cortado solo deja ver caras traseras.
    - La cámara se pone de frente a la cara cortada.
- **Vuelos de cámara.** Al seleccionar, despiezar o entrar en corte, la cámara sigue a su objetivo hasta que el despiece se para: la pieza puede estar moviéndose mientras vuela. La distancia se ajusta al tamaño medido.
  - En escritorio el sujeto se desplaza a la izquierda del panel.
  - En móvil se encuadra en la mitad alta, sobre la hoja inferior.
  - Cualquier gesto del usuario cancela el vuelo.
- **Interfaz.** Tres superficies de cristal como máximo: cabecera (tapa y ambiente juntos), barra de modos y panel. La regla y las etiquetas no usan desenfoque.
  - La regla es un deslizador accesible con forma de corte geológico. Las bandas descansan abajo y se separan con la misma ventana que sus capas en 3D, y el nombre de la capa que se mueve aparece debajo.
  - En móvil la regla se acorta y sube bajo la cabecera, y se oculta mientras está abierta la hoja inferior.
  - Una región viva anuncia selección, modo y despiece (este al soltar).
- **El JS inicial ya no depende del bloque 3D.** Desde la fase 1, `lab.ts` importaba `CameraRig` (drei), y el JS inicial cargaba el bloque de three de forma estática. Con la fase 4, además, el agrupador metió React en ese bloque. Ahora:
  - Las poses de cámara viven en `scene/pose.ts`, sin dependencias.
  - El grupo `three` no arrastra dependencias compartidas (`includeDependenciesRecursively: false`).

  JS inicial: 81,5 kB gzip. Bloque 3D: 483 kB, cargado con la escena. La cifra de 69,6 kB de la fase 3 era engañosa, porque el bloque 3D se cargaba igualmente.
- **Presupuesto medido (escritorio, 1440×900):**
  | Estado | Llamadas | Triángulos |
  |---|---|---|
  | Montado | 78 | 237k |
  | Despiece | 186 | 407k |
  | Rayos X | 172 | 377k |
  | Corte | 187–193 | 407k |
  | Selección con contorno | 176 | 413k |
  | Aislamiento | 34 | — |
  | Constelación | 14 | — |
- **Laboratorio:** se añaden `setExplode` (inmediato), `animateExplode`, `explode()`, `select`, `isolate`, `setMode`, `setCut`, `hover`, `state()` y `census()`. `setStep` llega en la fase 5.

## Fase 5 · Taller

- **Un solo sistema de posición.** `PoseSystem` sustituye a `ExplodeSystem`. Cada objeto se coloca como su posición de montaje × el desplazamiento de su capa de despiece en `t` × sus movimientos del taller en `s`.
  - Todo se expresa en mm del sistema del equipo y se convierte al espacio local de cada padre (grupos escalados, tapa girada, piezas reflejadas).
  - Los hijos restan la transformación de su antepasado movido, como ya hacía el despiece.
  - También mueve instancias sueltas de una malla instanciada (`nombre#i`): así cada tornillo sale por separado.
  - Despiece, taller y aislamiento comparten el mismo código. Al entrar en el taller el despiece vuelve a 0, para no mezclar dos recorridos que el usuario tendría que deshacer por separado.
- **Datos del taller.** Textos y vistas en `devices/laptop/steps.ts`, sin dependencias, porque la interfaz los carga desde el JS inicial. Movimientos en `disassembly.ts`. Cada movimiento lleva su paso, una subventana dentro del paso, traslación y/o giro alrededor de un pivote, y opcionalmente `park`: al terminar, la pieza sale de escena porque se ha apartado de la mesa.
  - Las transformaciones se encadenan en orden: un giro posterior usa el pivote ya desplazado.
  - `s` avanza a velocidad lineal con la duración propia de cada paso. Un salto de más de un paso va tres veces más rápido.
- **Dar la vuelta (paso 2).** El equipo gira 180° sobre su eje largo (Z), con pivote a media altura del equipo cerrado. Antes se levanta 168 mm, porque media anchura (156 mm) barre hacia abajo al girar; la prueba comprueba que ninguna esquina baja de la mesa. En el paso 13 vuelve boca arriba para separar la pantalla con la tapa cerrada y las capas en el mismo orden que el despiece.
  - Con el equipo boca abajo, «arriba» en el mundo es −Y del equipo. Los datos lo expresan con un ayudante `up(mm)`.
- **Piezas separadas para el taller:**
  - El zócalo SO-DIMM con sus dos pestañas y el módulo, que antes eran una sola malla.
  - Los zócalos M.2 con su separador y el tornillo de cada tarjeta.
  - Los tornillos de la tapa inferior, que pasan a ser hermanos de la tapa (no hijos): salen a la bandeja mientras la tapa sigue en su sitio.
  - El registro de volúmenes refleja la misma división, y el giro del módulo dentro de su zócalo se declara como contacto intencionado.
- **Movimientos según el gesto real:**
  - **Tornillos:** cuatro vueltas mientras suben 3 mm, salida recta y viaje a su hueco de la bandeja, uno tras otro.
  - **Tapa inferior:** se levanta primero por el borde delantero (7°) y luego sube.
  - **RAM:** las pestañas se abren 1,6 mm hacia fuera, el módulo gira 25° sobre el canto del zócalo y sale en ese ángulo.
  - **M.2:** primero el tornillo; la tarjeta se levanta 20° y sale a lo largo de sí misma.
  - **Refrigeración:** números 1–8 sobre los tornillos en orden cruzado (CPU y luego GPU) antes de levantarla; debajo queda la pasta.
  - **Placa:** los puertos se separan de sus aberturas solo 1,25 mm (la pared mide 1,2 mm y detrás hay torretas) y salen con la placa.
- **Ajustes de medidas para que el desmontaje sea limpio:**
  - El HDMI pasa de Z −17 a −15,5 y el primer USB-C izquierdo de −2 a −1.
  - En su posición anterior, el HDMI quedaba a 0,1 mm del zócalo de la RAM y no podía separarse de la pared sin tocarlo.
  - Las aberturas siguen separadas más de 2 mm.
- **Prueba de no interpenetración del taller.** Recorre `s` de 0 a 13 en pasos de 0,002 y comprueba cada pieza que se mueve contra todas las demás.
  - Cada pieza es una caja orientada (las giradas no se aproximan con su caja envolvente) y el choque se calcula con la prueba de los 15 ejes separadores.
  - También comprueba que 0 → 13 → 0 vuelve exactamente al montaje, que revertir a mitad no salta, que el paso 2 deja el equipo boca abajo y el 13 boca arriba, y que cada pieza del registro tiene actor.
- **Cámara por paso.** Cada paso define su vista en el mundo (con el equipo ya girado si toca). Al deshacer un paso se muestra la vista del paso que se deshace. En pantallas estrechas la distancia crece con la relación de aspecto.
- **Interfaz del taller.** La tarjeta sustituye al panel de pieza. Incluye:
  - Sentido (desmontaje o montaje), barra de 13 segmentos que permite saltar a cualquier paso, título y acción de cada sentido, herramienta, riesgo con su motivo y por qué en este orden.
  - Avisos destacados: variación entre modelos en el paso 1, y la batería de litio («si está hinchada, no la toques») en los pasos 5 y 10.
  - Botones anterior, reproducir y siguiente, y una nota fija: el recorrido es orientativo y manda el manual del fabricante.
  - El paso en curso se resalta con el contorno brasa de la selección.
  - En el taller no se eligen piezas con el puntero, y los modos y el despiece quedan desactivados.
- **Flujos.** Recorridos en mm que pasan por las piezas reales del modelo (`flows.ts`). Pulsos instanciados que avanzan en la CPU (pocos cientos) y una línea guía; ambos se dibujan sin prueba de profundidad porque son una explicación superpuesta.
  - Datos y energía comparten tinta. Se distinguen por el pulso: los datos, pequeños, juntos y rápidos; la energía, gruesa, espaciada y lenta. La brasa queda para el calor, como pide la paleta.
  - Encender un flujo pone el equipo montado y en rayos X. Despiezar, cambiar de modo o entrar en el taller los apaga.
  - Los tramos de la tapa se cuelgan del grupo de la tapa y siguen su ángulo.
  - La tecla narrada va en seis etapas, cada una con su vista. Las etapas ya contadas quedan como línea tenue y la actual pulsa en brasa.
  - Con movimiento reducido, los pulsos quedan quietos y espaciados.
- **Capturas.** `shoot.mjs` acepta `step` (con fracciones, para capturar a mitad de un paso), `dir`, `flow` y `key`, y desactiva las animaciones CSS al capturar. Con el render por software saturado, la animación de entrada del panel podía no haber avanzado y la tarjeta salía transparente.
- **JS inicial.** La tarjeta del taller importaba `disassembly.ts`, que arrastra three (`Matrix4`), y el bloque 3D volvía a precargarse con la página. Se separaron los textos en `steps.ts`. JS inicial: 88,6 kB gzip (antes 81,5; +7 kB de textos del taller y los flujos).
- **Laboratorio:** se añaden `setStep(n)` (inmediato y con fracciones), `animateStep`, `setDirection`, `workshop(on)`, `setFlows(ids)` y `setKeyStage(n)`. `state()` incluye `step`, `stepDrawn`, `workshop`, `flows` y `keyStage`.
- **Interior en el taller.** Se dibuja desde que se levanta la tapa inferior (paso 4). Al deshacer ese paso sigue visible hasta que la tapa termina de bajar. Del paso 0 al 3 el taller cuesta lo mismo que el equipo montado.
- **Vistas de RAM y tarjetas M.2.** Desde arriba, un giro de 25° sobre el canto apenas se nota (solo acorta el módulo un 10 %). Por eso las vistas de los pasos 6–8 son laterales o bajas, para que se lea la inclinación.
- **Recogida de la bandeja.** Al empezar el paso 13 se recogen la bandeja y todos los tornillos (los de la tapa y los de las M.2), porque cuelgan del equipo y girarían con él al darle la vuelta.
- **Presupuesto medido (escritorio, 1440×900):**
  | Estado | Llamadas | Triángulos |
  |---|---|---|
  | Taller, pasos 4–10 | 155–210 | 255k–456k |
  | Taller, pasos 11–13 | 54–111 | 86k–232k |
  | Flujos y tecla narrada | 176–191 | 377k–383k |
  | Móvil, taller | 205 | 319k |

  Todo dentro de ≤250 llamadas y ≤1,2M triángulos.
- **Animación real verificada sin movimiento reducido.** 0→2→0 llega exactamente a cada objetivo, sin errores de consola. En este equipo (render por software) va a 1–2 fotogramas por segundo, así que un paso nominal de 2,5 s tarda casi un minuto. No se pueden medir fps reales aquí.

## Fase 6 · Interfaz y contenido

### Contenido
- **Dónde vive el texto.** Todo el texto de piezas, pasos, flujos, capas y retos está en `packages/content/data/laptop/{es,en}.json`, validado con Zod (`deviceContent`). El TypeScript del dispositivo se queda con geometría, tiempos, cámaras y relaciones: los nombres y resúmenes provisionales de `catalog.ts`, `steps.ts`, `flows.ts` y `explode.ts` se han retirado para que no haya dos fuentes.
- **Carga.** Cada idioma es un fragmento aparte (unos 20 kB gzip), pedido al arrancar y al cambiar de idioma. Mientras llega el nuevo se sigue mostrando el anterior, para que la interfaz no quede en blanco.
- **Fichas.** Cada pieza (34, el mínimo era 24) trae:
  - qué es, analogía y los tres niveles de lectura;
  - datos técnicos con unidades, conexiones con su porqué, cómo falla y qué mirar antes de comprar;
  - un dato curioso con fuente.
- **Común o de este modelo.** Cada dato técnico lleva un ámbito: «Común» (vale para casi cualquier portátil) o «Este modelo» (propio del equipo ficticio). El panel lo marca con una etiqueta de borde continuo o discontinuo, no solo con color.
- **Datos verificables.** Los datos curiosos son hechos documentados, cada uno con su fuente en el JSON: Wikipedia para los hechos técnicos e históricos, IATA para el límite de baterías en cabina. Descarté los que no pude respaldar.
  - Ejemplo: «el PowerBook 500 fue el primer portátil con panel táctil» no se sostiene, porque hubo antecedentes. Quedó como «Apple estrenó el panel táctil en sus portátiles con la serie PowerBook 500».
- **Batería.** La etiqueta impresa decía 11,55 V y 6 060 mAh, que corresponde a tres celdas en serie, pero el modelo tiene cuatro (4S1P). Ahora dice 15,4 V, 4 545 mAh y 70 Wh. Una prueba comprueba que la etiqueta y la ficha coinciden.
- **Conexiones.** Siete piezas tenían un texto de conexión sin el enlace correspondiente en el catálogo (por ejemplo, la pila RTC con la placa). Las añadí al catálogo. Una prueba exige que coincidan exactamente en los dos idiomas.

### Idioma
- **Idioma por defecto.** Sin elección previa, español, aunque el navegador esté en inglés: el brief lo fija como idioma principal. Se cambia con «EN/ES» o con `?lang=en`.
- **Qué se guarda.** Idioma y nivel se guardan en `localStorage`, sin cookies. `<html lang>` sigue al idioma.
- **Interfaz.** Los textos de interfaz están en `i18n/ui.ts`, con un objeto por idioma del mismo tipo: si falta una clave en inglés, falla la comprobación de tipos.
- **Números.** Se formatean con la convención del idioma (16,8 mm en español, 16.8 mm en inglés), también en las cotas de la escena.

### Interfaz
- **Tres superficies de cristal.** El brief permite como mucho tres a la vez (cabecera, barra de modos y panel). Por eso el buscador va dentro de la cabecera, y la columna de sistemas, el cajón de piezas, los menús y la hoja de ayuda son superficies sólidas, sin desenfoque.
- **Columna izquierda.** Los sistemas están plegados en icono y etiqueta, y cada uno es un filtro. Encima, el selector de dispositivo: solo el portátil funciona; el resto aparece como constelación punteada con «En preparación» y `aria-disabled`.
- **Cajón de piezas.** «Piezas y filtros» abre sistema, dificultad, «solo ampliables» y el árbol de piezas. El árbol se recorre con ↑/↓, Inicio y Fin, y es la alternativa a la escena para quien no usa ratón.
- **Dificultad.** Se deduce del paso del taller en que la pieza queda a la vista (`reach` en el catálogo): hasta el 7 es fácil, del 8 al 10 media, y desde el 11 difícil. Los capuchones son fáciles porque salen sin abrir el equipo. El panel enlaza «Ver el paso n en el taller».
- **Ampliable.** Solo RAM, SSD y Wi-Fi. La batería se sustituye pero no se amplía.
- **Filtro en 3D.** Las piezas que cumplen el filtro quedan nítidas y el resto pasa al material de rayos X, así lo interior se ve a través de la carcasa.
  - Los descendientes que no cumplen se excluyen: la pantalla es de «pantalla», pero sus antenas son de «conectividad».
  - Con una pieza seleccionada manda la selección.
- **Buscador.** Combobox con lista (flechas, Intro, Esc). Busca en nombre, número de pieza y sinónimos del idioma activo y, si ya está cargado, también en los del otro.
  - Prioridad: término exacto, después prefijo, después prefijo de una palabra, después subcadena (desde tres letras).
  - A igualdad, la pieza menos profunda.
  - «disco duro» lleva al SSD.
- **Retos.**
  - «Encuentra la pieza que…» acepta la respuesta desde la escena, el árbol o el buscador. Un antepasado de la respuesta no cuenta como fallo, porque es el camino hasta ella: elegir «Refrigeración» antes de «Tubos de calor».
  - «Ordena el desmontaje» usa siete pasos, uno por fase. Se reordenan con botones (subir y bajar), no arrastrando, para que funcione igual con teclado y lector de pantalla.
  - El barajado es determinista y nunca sale ya ordenado.
- **Enlace compartible.** Los parámetros van en español: `pieza`, `modo`, `despiece`, `camara` (azimut, polar, distancia y objetivo), `lang` y `nivel`.
  - Se reescriben con `replaceState` (sin llenar el historial) al cambiar el estado y cuando la cámara se detiene.
  - Se conservan los parámetros ajenos, como `?lab`.
  - Al abrir un enlace, el despiece y la cámara se aplican un fotograma después de la selección: si no, la apertura automática de una pieza interior pisaría el valor de la URL.
  - La cámara se lee y se escribe a través de `cameraHandle` (`engine/runtime.ts`), para que la interfaz no arrastre el bloque 3D.
- **Ambiente.** Su botón no llevaba el texto visible dentro del nombre accesible (WCAG 2.5.3). Ahora se lee «Ceniza clara. Cambiar a ambiente Ceniza profunda».
- **Encuadre.** La cámara descuenta los dos lados: el panel (440 px) y la columna de sistemas (220 px), y centra el sujeto en el hueco que queda.
- **Encuadre al abrir un reto.** Abrir o cerrar un reto también reencuadra el equipo, porque su panel ocupa el mismo sitio que el de pieza.
- **Contorno con filtro.** Con un filtro activo y nada seleccionado, las piezas que lo cumplen llevan el contorno brasa, como la selección. Sin él, la RAM o el SSD se perdían en los rayos X. El cálculo de mallas se comparte entre la escena y el contorno (`filterMeshes`). Coste: unas 208 llamadas de dibujo con «solo ampliables», frente a 182 sin contorno.
- **Botones de pieza.** «Aislar» y «Subir un nivel» van bajo la analogía, no en una barra fija al pie. Fija y translúcida, tapaba los datos técnicos al desplazarse.
- **Tope de la órbita.** Sube de 22 a 30. En vertical (390 × 844) el portátil entero necesita una distancia de unos 28, y el tope de 22 lo dejaba pegado a los bordes. En vertical, el encuadre general y el de pieza llevan además más margen (×1,16 y ×1,45), para que las cotas no se salgan.

### Móvil
- **Hoja inferior.** Tiene tres alturas:
  - recogida: 7,25 rem, solo el título;
  - media: el modelo queda en el 58 % superior;
  - desplegada.
- **Asa.** Se arrastra (ajusta a la altura más cercana al soltar), se pulsa para pasar a la siguiente o se maneja con ↑/↓. Con puntero táctil, controles y opciones miden al menos 44 px.
- **Botones flotantes.** El botón de piezas se oculta mientras hay una hoja abierta, para no montarse sobre ella. Por debajo de 400 px la barra de modos reduce el relleno lateral para que sus siete botones (de 44 px) quepan en una fila.
- **Pantalla.** La regla de estratos baja al borde derecho, al alcance del pulgar. El cajón de piezas es un botón redondo abajo a la izquierda y se abre como hoja. La cabecera reduce tapa, ambiente, idioma, enlace y ayuda a un menú «Más opciones».

### Sin WebGL 2
- La página muestra todo el contenido en texto, con índice de piezas, fichas completas y los 13 pasos con sus avisos. Es un documento normal, legible con teclado y lector de pantalla.

### Laboratorio y pruebas
- **Laboratorio.** `__lab` gana `setLocale`, `setLevel`, `setFilter` y `challenge`, y `state()` devuelve también idioma, nivel, filtro y reto.
- **Capturas.** Aceptan `lang`, `level`, `filter`, `diff`, `upgr`, `find` y `order`, y acciones de interfaz reales: `btn`, `type`, `press` y `scroll`.
- **Servidor.** Guarda `index.html` en memoria al arrancar: tras cada compilación hay que reiniciarlo, o la página pide un JS que ya no existe y queda en blanco. Me costó dos rondas de capturas fallidas.
