// Navegador de las pruebas E2E: BROWSER=chromium (por defecto, el del sistema), firefox o webkit
// (los de Playwright: `npx playwright-core install firefox webkit`).
import { chromium, firefox, webkit } from "playwright-core";

export const browserName = process.env.BROWSER ?? "chromium";

export function launch() {
  if (browserName === "firefox") return firefox.launch({ firefoxUserPrefs: { "webgl.force-enabled": true } });
  if (browserName === "webkit") return webkit.launch();
  return chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
}

/** Avisos conocidos que no proceden del proyecto. */
export const knownNoise = (text) =>
  /THREE\.Clock: This module has been deprecated/.test(text) ||
  // Firefox y WebKit avisan de rendimiento de WebGL por software; no son errores de la aplicación.
  /WebGL warning|GPU stall|ReadPixels|software rendering/i.test(text);
