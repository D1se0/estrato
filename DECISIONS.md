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
