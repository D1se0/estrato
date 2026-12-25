import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // GitHub Pages sirve el sitio bajo /<repo>/: el flujo de publicación pasa BASE_PATH=/<repo>/.
  // En local y con el servidor propio, la raíz.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  resolve: { conditions: ["source"] },
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:4173" } },
  build: {
    target: "es2023",
    // El bloque 3D (three + r3f + postprocesado) pesa ~460 kB gzip y se carga aparte, tras el JS inicial.
    chunkSizeWarningLimit: 1600,
    // Nunca incrustar tipografías como data: (la CSP solo admite font-src 'self').
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rolldownOptions: {
      output: {
        // El bloque 3D va aparte del JS inicial (presupuesto de 250 kB gzip sin contarlo).
        advancedChunks: {
          // Sin arrastrar dependencias compartidas (React, zustand) al bloque 3D: el JS inicial no
          // debe depender de él.
          includeDependenciesRecursively: false,
          groups: [{ name: "three", test: /node_modules[\\/](three|@react-three|postprocessing|three-stdlib|camera-controls|maath|n8ao)/ }],
        },
      },
    },
  },
});
