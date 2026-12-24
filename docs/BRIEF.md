# PROMPT: Atlas 3D interactivo de hardware ("ESTRATO", nombre provisional)

## 0. Tu papel y cómo debes trabajar

Eres a la vez director de arte, artista técnico 3D (Three.js/GLSL), ingeniero frontend sénior y divulgador de hardware. Vas a construir una web en Node.js + React donde cualquier persona pueda explorar, desmontar y entender un ordenador por dentro.

Reglas de trabajo:

1. Trabaja por las fases de la sección 14, en orden. No empieces una fase si la anterior no cumple su criterio de salida.
2. **Mira lo que construyes.** Tras cada cambio visual, abre la página en un navegador, haz capturas, ábrelas y critícalas. Que compile no significa que se vea bien.
3. Prioridad si algo entra en conflicto: calidad del modelo 3D > claridad didáctica > fluidez > cantidad de funciones.
4. No dejes `TODO`, botones sin función, textos de relleno ni piezas representadas por cajas lisas.
5. Decide tú los detalles menores y anótalos en `DECISIONS.md`. Pregunta solo si algo bloquea o cambia el alcance.
6. No afirmes que algo está probado si no has ejecutado la prueba. Si algo falla o no puedes comprobarlo, dilo.

---

## 1. Visión

Una sala de estudio silenciosa, de luz gris ceniza, donde un portátil flota como una pieza de museo. El usuario lo gira, lo abre, lo atraviesa con la vista y lo desmonta pieza a pieza. Cada pieza explica qué es, qué hace y cómo se conecta con las demás.

**El objeto es la interfaz.** No es una landing con un modelo incrustado: la escena ocupa toda la pantalla y los paneles de cristal aparecen solo cuando aportan algo.

**Público:** personas sin conocimientos previos, estudiantes y aficionados. Debe entenderlo alguien de 14 años sin aburrir a un técnico.

**Alcance de esta entrega:** un único dispositivo completo, un portátil genérico de gama media-alta, sobre una arquitectura lista para añadir otros. Mejor un portátil extraordinario que seis dispositivos mediocres.

### Referencia: https://mindcorpus.org/

Ábrela y obsérvala. Úsala solo como referencia de nivel de detalle y puesta en escena:

- Un único objeto protagonista, enorme, sobre un fondo casi vacío.
- El objeto está formado por miles de puntos conectados por líneas finísimas, y cada región se distingue por su color.
- La forma se percibe por densidad y profundidad, no por contornos.
- La interfaz es mínima: tipografía grande y discreta, y mucho aire.

**No copies** su cerebro, marca, textos, paleta multicolor, fondo negro ni maquetación. Nuestra traducción de esa idea es el *modo constelación* (sección 7.4): el portátil se disuelve en partículas y se recompone, en tonos ceniza.

---

## 2. Stack

Versiones publicadas en npm a 23/12/2026. Compruébalas al instalar y revisa las *peer dependencies*; si algo no es compatible, usa la última versión que sí lo sea y anótalo.

| Área | Tecnología |
|---|---|
| Runtime | Node.js 22 LTS o superior |
| UI | React 19.3, TypeScript 7.1 estricto, Vite 8.4 |
| 3D | three 0.188, @react-three/fiber 9.8, @react-three/drei 10.7 |
| Posprocesado | @react-three/postprocessing 3.2 (requiere `postprocessing` 6) |
| Animación | GSAP 3.15 para líneas de tiempo 3D, Motion 15 para la interfaz |
| Estado | Zustand 5.1 |
| Estilos | Tailwind CSS 4.3 + variables CSS propias |
| Rutas e idiomas | react-router 8.5, i18next 27 |
| Raycasting | three-mesh-bvh 0.10 |
| Servidor | Fastify 5.12 |
| Validación | Zod 4.6 |
| Optimización de modelos | @gltf-transform/cli 4.5 |
| Pruebas | Vitest 5.1, Playwright 1.66, axe-core |

- Renderiza con `WebGLRenderer` (WebGL 2). No uses `WebGPURenderer`: la cadena de posprocesado elegida no está hecha para él.
- Usa tipografías con licencia libre y alojadas en el proyecto. Sin CDN en tiempo de ejecución.
- Sin base de datos, cuentas ni cookies de seguimiento.

**Servidor Node:** sirve el build y expone `GET /api/devices` (con filtros), `GET /api/devices/:slug` y `GET /api/health`. Compresión, cabeceras de seguridad, CSP y caché larga para recursos con hash.

---

## 3. Arquitectura

```
apps/
  web/src/
    app/            rutas, proveedores, layout
    scene/          Canvas, cámaras, luces, entorno, posprocesado
    devices/laptop/
      dimensions.ts   única fuente de medidas (mm)
      parts/          un archivo por pieza o subconjunto
      materials/
      disassembly.ts  pasos y líneas de tiempo
    engine/         explosión, selección, disección, partículas, flujos
    ui/             componentes de cristal
    store/
  server/
packages/content/   JSON por dispositivo e idioma + esquemas Zod
tests/              unit, e2e, visual
```

- El motor (`engine/`) no conoce el portátil: recibe datos. Añadir un dispositivo no debe obligar a tocarlo.
- Las animaciones por fotograma usan refs y `useFrame`. **Nunca** `setState` en cada fotograma.
- Un único valor manda sobre la posición de cada pieza. Explosión, desmontaje guiado y aislamiento se mezclan en un solo sistema para que no compitan entre sí.

### Modelo de datos

```ts
type Part = {
  id: string;                    // "cooling.fan.left"
  parentId?: string;
  system: "chasis" | "pantalla" | "entrada" | "placa" | "memoria"
        | "almacenamiento" | "refrigeracion" | "energia" | "conectividad" | "audio";
  position: [number, number, number];   // mm, centro
  size: [number, number, number];       // mm
  explode: { offset: [number, number, number]; start: number; end: number };
  connectsTo: { partId: string; kind: "datos" | "energia" | "calor" | "mecanica" }[];
  replaceable: "si" | "con-cuidado" | "no";
  camera: { azimuth: number; polar: number; distance: number };
  contentKey: string;
};
```

---

## 4. El portátil: especificación 3D

Diseño genérico y original. Sin logotipos, sin marcas y sin imitar un modelo real reconocible.

### 4.1 Cómo se modela

Por defecto, geometría paramétrica en TypeScript a partir de `dimensions.ts`: perfiles `Shape` + extrusión con bisel, `LatheGeometry`, barridos sobre curvas, instancias y texturas generadas. Si dispones de Blender y puedes ejecutarlo y ver sus renders, úsalo para las piezas orgánicas y exporta GLB. No descargues modelos de terceros sin licencia compatible y verificada.

Reglas que separan lo profesional de lo amateur:

- **Ninguna arista viva.** Todo borde visible lleva bisel o radio (0,15–0,4 mm en piezas pequeñas, 1,5–3 mm en el chasis).
- **Grosores reales.** Las carcasas tienen espesor y cara interior: nervios, torretas de tornillo, clips, refuerzos.
- **Juntas visibles** de 0,1–0,3 mm entre piezas.
- **Detalle a tres distancias:** silueta atractiva de lejos, piezas legibles a media distancia, y microdetalle de cerca (serigrafía, soldaduras, textura del metal).
- **Nada flota:** cada pieza tiene un anclaje o conector que justifica su posición.

### 4.2 Sistema de coordenadas

Medidas en milímetros. En escena, 1 unidad = 100 mm. Origen en el centro de la planta de la base; **X** a la derecha del usuario, **Y** hacia arriba (Y=0 es la cara inferior de la base), **Z** hacia el usuario.

Base: 312 × 221 × 11,5 mm. Tapa: 312 × 221 × 5 mm. Eje de bisagra: Z=−104, Y=11,5. Apertura: 0°–135°; reposo a 110°.

### 4.3 Distribución interna

Colocación de partida. Los componentes de la placa miran hacia abajo, como en un portátil real, y se ven al quitar la tapa inferior.

| Pieza | Tamaño X×Z (mm) | Centro (X, Z) | Rango Y |
|---|---|---|---|
| Tapa inferior | 312 × 221 | 0, 0 | 0 – 1 |
| Carcasa superior (reposamanos) | 312 × 221 | 0, 0 | 10 – 11,5 |
| Teclado | 275 × 98 | 0, −31 | 7,2 – 11,3 |
| Panel táctil | 130 × 78 | 0, 64 | 7,6 – 11,3 |
| Batería (4 celdas, 70 Wh) | 250 × 78 | 0, 62 | 1,3 – 6,8 |
| Altavoces (×2) | 16 × 78 | ±139, 62 | 1,5 – 6,5 |
| Placa base, zona central | 148 × 118 | 0, −41 | 5,8 – 6,8 |
| Placa base, brazos laterales | 74 × 46 | ±111, −5 | 5,8 – 6,8 |
| CPU | 50 × 25 | −34, −58 | 4,4 – 5,8 |
| GPU | 37 × 37 | 38, −58 | 4,4 – 5,8 |
| VRAM (×4) | 14 × 12 | (66, −68) (66, −48) (28, −86) (48, −86) | 4,6 – 5,8 |
| Fases de alimentación CPU | 50 × 8 | −34, −32 | 3,8 – 5,8 |
| RAM SO-DIMM (×2) | 69,6 × 30 | −37, −8 y −110, −8 | 1,6 – 5,8 con zócalo |
| SSD M.2 2280 | 80 × 22 | 45, −8 | 3 – 5,8 con zócalo |
| Wi-Fi M.2 2230 | 30 × 22 | 108, −8 | 3 – 5,8 con zócalo |
| Pila RTC | Ø 12 | 133, −14 | 3,8 – 5,8 |
| Ventiladores (×2) | 62 × 62 | ±108, −62 | 1,3 – 6,3 |
| Aletas disipadoras (×2) | 60 × 8 | ±108, −100 | 3,2 – 6,5 |
| Bases de cobre | sobre CPU y GPU | −34, −58 y 38, −58 | 3,2 – 4,4 |
| Tubos de calor (×3) | 6 de ancho | de CPU/GPU a las aletas, por Z≈−100 | 1,7 – 3,2 |
| Bisagras (×2) | 28 × 9 | ±62, −105,5 | 7 – 13 |

Puertos (10 mm de profundidad, alineados con aberturas reales del chasis): izquierda, HDMI (Z=−17) y dos USB-C (Z=−2 y 11); derecha, USB-A (Z=−15), USB-C (Z=0) y audio de 3,5 mm (Z=11).

Es una base, no un dogma: escribe una prueba que detecte intersecciones y corrige las medidas si dos piezas chocan. Los contactos intencionados se declaran en una lista de excepciones.

### 4.4 Detalle mínimo por pieza

**Chasis.** Aluminio granallado; canto inferior biselado que afina la silueta; tornillos con cabeza Torx modelada; rejillas con perforación real; patas de goma; por dentro, nervios y torretas.

**Pantalla.** Panel de 14" 16:10 (301,6 × 188,5 mm activos), separable en capas didácticas: cristal, panel LCD, difusores, guía de luz, tira LED y tapa. Cámara, micrófonos, cable plano que atraviesa la bisagra. Encendida, muestra una interfaz abstracta original, no un sistema operativo real.

**Teclado.** Distribución ISO española con Ñ, teclas instanciadas con cara superior levemente cóncava, leyendas nítidas y retroiluminación tenue. Una tecla se puede desmontar: capuchón, mecanismo de tijera, cúpula de goma y membrana.

**Placa base.** PCB grafito mate, no verde. Pistas con dirección lógica entre chips, vías, planos de cobre, taladros, serigrafía con referencias (C102, R45, U7) y centenares de componentes SMD instanciados en grupos coherentes: condensadores alrededor de los chips, bobinas junto a los MOSFET. Nunca repartidos al azar.

**CPU y GPU.** Sustrato, die pulido, condensadores perimetrales y pasta térmica visible al retirar el disipador. Zoom adicional al die con bloques esquemáticos (núcleos, caché, GPU integrada, controlador de memoria), rotulado como "representación simplificada".

**RAM y SSD.** Contactos dorados, muesca en su sitio, chips, controlador, pestañas metálicas de sujeción y etiqueta sin marca.

**Refrigeración.** Ventiladores con al menos 45 aspas curvas, buje y carcasa abierta; tubos de cobre aplanados con curvas suaves; aletas individuales; tornillos con muelle.

**Batería.** Cuatro celdas de polímero con envoltura mate, circuito de protección, cable y conector, y etiqueta con advertencias genéricas.

**Cables.** Coaxiales de antena, FPC de teclado y panel táctil, cables de ventilador. Son curvas con grosor. Al separar las piezas, el cable se desconecta por su conector: **no se estira como un chicle**.

### 4.5 Materiales

`MeshPhysicalMaterial` con valores físicamente razonables:

| Material | Color | Metal | Rugosidad | Nota |
|---|---|---|---|---|
| Aluminio ceniza | #8E9092 | 1 | 0,38 | grano fino en normal y rugosidad |
| Grafito | #3A3C3F | 0,1 | 0,6 | piezas internas |
| PCB | #26292B | 0 | 0,55 | clearcoat 0,3 |
| Cobre | #B87B5A | 1 | 0,28 | variación sutil de rugosidad |
| Dorado de contactos | #C9A86A | 1 | 0,25 | solo contactos |
| Silicio | #55585E | 0,9 | 0,08 | iridiscencia muy leve |
| Goma | #1F2021 | 0 | 0,9 | |

El cobre y el dorado son los únicos tonos cálidos del objeto. Al abrir un portátil gris y descubrirlos debe sentirse como un hallazgo.

---

## 5. Dirección de arte

**Concepto:** ceniza, vidrio y luz. Frialdad mineral, tacto suave.

### Paleta

```css
--ash-950:#17181A;  --ash-900:#1F2123;  --ash-800:#2C2E31;
--ash-700:#3D4043;  --ash-600:#565A5E;  --ash-500:#74787C;
--ash-400:#979B9E;  --ash-300:#B7BABC;  --ash-200:#D3D5D6;
--ash-100:#E7E8E8;  --ash-50:#F4F4F3;
--ember:#D9825B;    /* brasa: acento único */
```

`--ember` se reserva para la pieza seleccionada, el paso actual y el flujo de calor; menos del 3 % de la pantalla. Los sistemas se distinguen por icono, etiqueta y tono de gris, no por un arcoíris.

Dos ambientes: **Ceniza clara** (por defecto, fondo de #D3D5D6 a #979B9E) y **Ceniza profunda** (de #2C2E31 a #17181A). El cambio anima también las luces 3D.

### Glassmorphism con criterio

- Desenfoque de 18–28 px, saturación 115 %, relleno translúcido entre 45 % y 68 %.
- Borde de 1 px con degradado de luz: claro arriba a la izquierda, casi invisible abajo a la derecha.
- Reflejo especular que sigue levemente al puntero, y grano al 2–3 %.
- El texto siempre cumple contraste AA **sobre el peor fondo posible**. Si el modelo pasa por detrás, el panel gana opacidad.
- Máximo 3 superficies con `backdrop-filter` a la vez; nunca cristal sobre cristal. Alternativa sólida si el navegador no lo admite o el usuario prefiere menos transparencia.

### Tipografía

Una grotesca con carácter para títulos y texto, y una monoespaciada para cotas y datos técnicos. Elige una pareja libre que no sea la opción automática de siempre y justifícala. Texto de lectura ≥ 16 px; nada por debajo de 12 px.

### Ideas propias que quiero ver

- **Regla de estratos:** en lugar de un deslizador, un corte geológico vertical del portátil. Cada capa es una lámina; arrastrar por ella separa el modelo. Es la firma visual del producto.
- **Cotas vivas:** líneas finas de plano técnico que se dibujan al seleccionar una pieza, con su medida real.
- **Sombra que cuenta:** la sombra de contacto se fragmenta a medida que el objeto se abre.
- **Números de pieza** grabados junto a cada elemento, como en una lámina de anatomía.

### Prohibido

Degradados morado-azul, neones, estética gamer, emojis como iconos, rejillas de tarjetas idénticas, *hero* centrado con dos botones, "bento" genérico, brillos por todas partes y textos tipo "Descubre el futuro".

---

## 6. Escena, luz y cámara

- **Luz:** entorno de estudio propio (softbox grande cenital, dos tiras laterales, relleno frontal tenue) generado con `Lightformer`, más una luz clave con sombras suaves. Los reflejos deben recorrer los biseles al girar.
- **Tone mapping:** AgX o ACES; compara ambos con capturas. Cuida el espacio de color: texturas de color en sRGB, datos en lineal.
- **Posprocesado sutil:** oclusión ambiental, bloom solo en emisivos reales, viñeta mínima y antialiasing. Profundidad de campo solo al aislar una pieza.
- **Fondo:** ciclorama continuo sin horizonte, con polvo muy fino y casi imperceptible.
- **Cámara:** órbita con inercia y límites que impidan atravesar el modelo o perderlo. Focal equivalente de 50–70 mm. Los vuelos entre piezas son arcos suaves de 0,9–1,4 s que el usuario puede interrumpir en cualquier momento.
- **Encuadre consciente de la interfaz:** el objeto se centra en el espacio libre, no detrás del panel.

---

## 7. Experiencia e interacción

### 7.1 Entrada (máx. 4 s, se puede saltar)
Las partículas dibujan el portátil, se condensan en superficie sólida, la tapa se abre y la pantalla se enciende. La interfaz aparece después. Se ve una vez por sesión. El progreso de carga es real.

### 7.2 Explorar
- Arrastrar gira, rueda o pellizco acerca, clic selecciona, doble clic aísla, `Esc` retrocede un nivel.
- Al pasar por encima: contorno fino y nombre junto a la pieza.
- Al seleccionar: la cámara viaja, el resto se vuelve cristal esmerilado, y aparecen cotas, conexiones y panel.
- La jerarquía se recorre: portátil → placa base → CPU → die.

### 7.3 Despiece continuo
La regla de estratos controla un valor de 0 a 1. Al empezar, la tapa se cierra (0–0,12) y el conjunto se separa en vertical. Desplazamientos finales de partida en Y (mm):

| Grupo | Y | Grupo | Y |
|---|---|---|---|
| Tapa exterior | +280 | Placa base | 0 |
| Panel de pantalla | +235 | RAM, SSD, Wi-Fi | −30 |
| Marco y cristal | +195 | Batería y altavoces | −45 |
| Carcasa superior | +135 | Refrigeración | −80 |
| Capuchones | +110 | Tapa inferior | −145 |
| Teclado y panel táctil | +90 | Tornillos | −180 |

Ventanas de tiempo solapadas, suavizado sin rebotes y totalmente reversible. Ninguna pieza atraviesa a otra de forma visible.

### 7.4 Modos de visión
- **Sólido:** materiales reales.
- **Rayos X:** carcasa translúcida con Fresnel en los bordes, interior visible.
- **Constelación:** el modelo como nube de puntos muestreada de su propia superficie (30–80 mil según dispositivo), unidos por líneas finas. Transición mediante shader con ruido, sin cortes. Al seleccionar un sistema, sus puntos se iluminan.
- **Corte:** plano de sección arrastrable con las caras cortadas rellenas.

### 7.5 Desmontaje guiado
Modo taller, con pasos, barra de avance y botones anterior/siguiente/reproducir:

1. Apagar, desconectar el cargador y cerrar la tapa.
2. Girar el equipo boca abajo.
3. Sacar los tornillos: cada uno gira sobre su eje mientras sube y se coloca en una bandeja.
4. Soltar los clips y levantar la tapa inferior.
5. **Desconectar la batería** antes de tocar nada más.
6. Extraer la RAM: se abren las pestañas, el módulo sube unos 25° y sale.
7. Extraer el SSD: tornillo, inclinación y salida.
8. Retirar la tarjeta Wi-Fi y sus antenas.
9. Desconectar ventiladores y retirar la refrigeración en orden cruzado. Se ve la pasta térmica.
10. Retirar la batería.
11. Soltar cables y extraer la placa base.
12. Retirar altavoces, teclado y panel táctil.
13. Separar la pantalla y sus capas.

Cada paso muestra herramienta, riesgo y por qué se hace en ese orden. El montaje es la secuencia inversa. Avisa de que cada modelo real varía, de que hay que seguir el manual del fabricante, y de que no se debe perforar, doblar ni calentar una batería de litio; si está hinchada, no se toca y se acude a un servicio técnico.

### 7.6 Flujos
Capas activables que muestran el sistema en marcha:
- **Datos:** pulsos del SSD a la RAM y a la CPU.
- **Energía:** del USB-C a la batería y a los reguladores.
- **Calor:** del die a la pasta, el cobre, las aletas y el aire expulsado.
- **"¿Qué pasa cuando pulso una tecla?":** recorrido narrado de tecla a pantalla en 6 pasos.

### 7.7 Filtros y catálogo
Selector lateral de cristal con siluetas dibujadas: portátil, sobremesa, tarjeta gráfica, placa base, móvil, consola. Solo el portátil está disponible; el resto se muestra en constelación tenue con la etiqueta "En preparación" y sin aparentar que funciona. Dentro del portátil se filtra por sistema, dificultad y si la pieza se puede ampliar. Buscador con sinónimos ("memoria", "ram", "disco duro" → SSD) que vuela hasta la pieza.

### 7.8 Aprender
- Tres niveles de lectura: **Básico**, **Intermedio** y **Técnico**.
- Modo reto: "Encuentra la pieza que…" y "Ordena el desmontaje", con respuestas razonadas.
- Enlace compartible: la URL guarda pieza, modo, despiece y cámara.

---

## 8. Contenido didáctico

Español de España como idioma principal e inglés como segundo. Para cada una de las piezas principales (mínimo 24):

- Nombre, sistema y número de pieza.
- Qué es, en una frase.
- Analogía cotidiana que no engañe.
- Qué hace, en los tres niveles de lectura.
- Datos técnicos con unidades.
- Con qué se conecta y por qué.
- Cómo notas que falla.
- Si se puede sustituir y qué mirar antes de comprar.
- Un dato curioso **verificable**.

Tono claro, directo y sin exageraciones. Contrasta los datos con documentación fiable y guarda las fuentes en el JSON. Si no puedes verificar un dato, no lo incluyas. Distingue lo que es común a todos los portátiles de lo que es propio de este modelo ficticio.

---

## 9. Interfaz

**Escritorio (≥ 1024 px):** modelo a pantalla completa; marca y buscador arriba; sistemas a la izquierda, plegados en iconos con etiqueta; panel de pieza a la derecha (360–420 px), solo con algo seleccionado; regla de estratos en el borde; modos de visión abajo.

**Móvil:** no es el escritorio encogido. Modelo en el 55–60 % superior, hoja inferior con tres alturas, regla de estratos en vertical al alcance del pulgar, y objetivos táctiles ≥ 44 px. Los gestos sobre el modelo no hacen scroll de la página.

Diseña todos los estados: carga, error, vacío, hover, foco, activo y desactivado. Sin WebGL 2: vistas prerrenderizadas del portátil y todo el contenido en texto.

---

## 10. Movimiento

- Interfaz 180–320 ms; piezas 600–1200 ms; cámara 900–1400 ms.
- Metal: arranque lento y parada precisa. Tornillos: rotación acoplada al avance. Cristal: aparece por opacidad y desenfoque, sin rebotar.
- Todo se puede interrumpir y revertir desde el punto actual, sin saltos.
- Con `prefers-reduced-motion`: sin entrada, sin vuelos y sin movimiento ambiental; fundidos cortos en su lugar.
- Sonido opcional, desactivado por defecto: clic de tornillo, clip y conector.

---

## 11. Accesibilidad

- WCAG 2.2 AA.
- Árbol de piezas navegable con teclado, equivalente a la escena. Todo lo que se hace con ratón se hace sin él.
- Foco visible y orden lógico. Cambios de pieza y de paso anunciados con `aria-live`.
- Ninguna información depende solo del color.
- Atajos: `1–4` modos, `E` despiece, `←/→` pasos, `/` buscar, `?` ayuda.

---

## 12. Rendimiento

| Métrica | Escritorio medio | Móvil medio |
|---|---|---|
| Fotogramas | 60 fps | ≥ 30 fps estables |
| Draw calls | ≤ 250 | ≤ 120 |
| Triángulos visibles | ≤ 1,2 M | ≤ 350 k |
| DPR máximo | 2 | 1,5 |
| JS inicial (gzip) | ≤ 250 kB, sin contar el bloque 3D | igual |
| LCP | ≤ 2,5 s | ≤ 3,5 s |

- Instancia teclas, tornillos, SMD, aspas y aletas. Fusiona lo estático que no se selecciona por separado.
- Tres niveles de detalle: el interior no se dibuja con el portátil cerrado, y el microdetalle solo de cerca.
- Calidad adaptativa: baja en este orden DPR, oclusión ambiental, partículas y sombras. No oscila entre niveles.
- `frameloop="demand"` en reposo. Pausa con la pestaña oculta.
- Cuidado con `transmission`: añade pasadas de render. Solo en una o dos piezas y nunca en móvil.
- Libera geometrías, materiales y texturas. Recupera la escena si se pierde el contexto WebGL.

---

## 13. Pruebas

Expón solo en desarrollo y pruebas `window.__lab` con: `setExplode(n)`, `select(id)`, `setMode(m)`, `setStep(n)`, `setCamera(...)`, `freeze()`, `ready` y `stats()`. Fija la semilla de toda aleatoriedad.

**Unitarias (Vitest):** esquemas de contenido; toda pieza tiene texto en ambos idiomas; conexiones sin referencias rotas; explosión 0 → 1 → 0 devuelve exactamente la posición inicial; sin intersecciones no declaradas con el equipo montado; los puertos coinciden con sus aberturas.

**E2E (Playwright, en Chromium, Firefox y WebKit):** entrada y salto; selección por clic y por teclado; búsqueda; filtros; desmontaje completo hacia delante y hacia atrás; clics rápidos en mitad de una animación; cambio de idioma y ambiente; URL compartida; pérdida de contexto WebGL; cero errores en consola.

**Visuales:** capturas en 1440×900, 1920×1080, 1024×768, 390×844 y 360×800, en ambos ambientes, de: cerrado, abierto, despiece al 25/50/75/100 %, cada modo de visión, cada paso del taller y primer plano de CPU, RAM, SSD, ventilador, tecla y puertos.

**Accesibilidad:** axe sin incidencias graves y recorrido completo solo con teclado.

**Rendimiento:** mide en un equipo con GPU real. Un navegador sin GPU renderiza por software y sus fps no valen; en ese caso comprueba draw calls, triángulos y memoria, y deja indicado que los fps están pendientes de medir.

### Revisión visual obligatoria

Abre cada captura y responde por escrito en `VISUAL_REVIEW.md`:

1. ¿Parece un producto fotografiado o un objeto de programación?
2. ¿Hay z-fighting, sombras con bandas, bordes dentados, normales invertidas o texturas borrosas?
3. ¿Alguna pieza flota, atraviesa otra o tiene un tamaño inverosímil?
4. ¿Se lee todo el texto sobre el cristal, en el peor fondo?
5. ¿Algún panel o etiqueta tapa lo importante o se solapa?
6. ¿Se reconoce cada componente sin leer su nombre?
7. ¿Qué tres cosas haría mejor un estudio de primer nivel?

Corrige y repite, con un mínimo de tres rondas documentadas con capturas de antes y después.

---

## 14. Fases

| Fase | Entrega | Criterio de salida |
|---|---|---|
| 1. Cimientos | Proyecto, servidor, tokens visuales, escena con luz y cámara | Una caja de aluminio biselada ya parece metal de verdad |
| 2. Exterior | Chasis, tapa, pantalla, teclado, puertos | Cerrado y abierto resisten un primer plano |
| 3. Interior | Todas las piezas de la sección 4 | Sin intersecciones y reconocibles sin etiqueta |
| 4. Motor | Selección, despiece, modos de visión | Reversible, interrumpible y fluido |
| 5. Taller | Desmontaje guiado, cables, flujos | Los 13 pasos en ambos sentidos |
| 6. Interfaz y contenido | Paneles, filtros, buscador, textos, retos, móvil | Contenido completo en dos idiomas |
| 7. Pulido | Rendimiento, accesibilidad, pruebas, tres rondas visuales | Se cumple la sección 15 |

Al cerrar cada fase muestra capturas, qué has comprobado y qué queda débil. Haz un commit por hito.

**La fase 2 es el filtro de calidad:** si el exterior no impresiona, no sigas añadiendo funciones; mejora geometría, materiales y luz.

---

## 15. Definición de terminado

- [ ] `npm install && npm run dev` funciona en una máquina limpia, y `npm run build && npm start` sirve producción.
- [ ] Tipos, lint y todas las pruebas en verde.
- [ ] Todas las piezas de la sección 4.3 existen, se seleccionan y tienen contenido.
- [ ] Despiece, taller, modos, flujos, filtros y buscador funcionan en escritorio y móvil.
- [ ] Presupuestos de rendimiento cumplidos o desviaciones explicadas con datos.
- [ ] Cero errores en consola y cero textos de relleno.
- [ ] Tres rondas de revisión visual documentadas.
- [ ] `README.md` con arranque, arquitectura y guía para añadir un dispositivo.
- [ ] Licencias de fuentes, texturas y modelos registradas en `CREDITS.md`.

---

## 16. Empieza así

1. Resume en 10 líneas como máximo qué vas a construir y los tres mayores riesgos.
2. Mira la referencia y anota qué principio tomas y qué evitas copiar.
3. Propón la pareja tipográfica y la composición de la pantalla principal.
4. Ejecuta la fase 1 y enséñame capturas antes de pasar a la 2.
