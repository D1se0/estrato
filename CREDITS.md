# Créditos y licencias

## Tipografías
- **Schibsted Grotesk**: © 2023 The Schibsted-Grotesk Project Authors. SIL Open Font License 1.1. Distribuida mediante `@fontsource-variable/schibsted-grotesk`.
- **Martian Mono**: © 2020 The Martian Mono Project Authors (Evil Martians). SIL Open Font License 1.1. Distribuida mediante `@fontsource/martian-mono`.

## Texturas y modelos
- Todas las texturas (grano del aluminio y grano de los paneles de cristal) se generan por código con semilla fija. No hay texturas de terceros.
- Toda la geometría del portátil se genera por código a partir de `apps/web/src/devices/laptop/dimensions.ts`. No hay modelos de terceros.

## Sonido
- Los sonidos del taller (tornillo, clip, conector) se sintetizan en el navegador con Web Audio (`apps/web/src/engine/sound.ts`): ruido con semilla fija y osciladores. No hay grabaciones ni archivos de terceros.

## Bibliotecas
Se instalan con npm; sus licencias viajan en `node_modules`. Se usan sin modificar.

| Biblioteca | Licencia | Uso |
|---|---|---|
| three, @react-three/fiber, @react-three/drei, @react-three/postprocessing | MIT | escena 3D |
| postprocessing | Zlib | posprocesado |
| react, react-dom, zustand | MIT | interfaz y estado |
| gsap | Licencia estándar sin coste de GSAP (https://gsap.com/standard-license) | animación de la tapa |
| three-mesh-bvh, three-bvh-csg | MIT | operaciones de geometría |
| fastify, zod, tailwindcss | MIT | servidor, esquemas, estilos |
| vitest, oxlint | MIT | pruebas y análisis (solo desarrollo) |
| playwright-core | Apache-2.0 | pruebas E2E y capturas (solo desarrollo) |
| axe-core | MPL-2.0 | auditoría de accesibilidad en las pruebas (solo desarrollo; no se distribuye con la web) |
