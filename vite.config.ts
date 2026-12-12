import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { VitePWA } from "vite-plugin-pwa";

// BASE: no GitHub Pages o site fica em /<repositorio>/. O workflow define VITE_BASE.
const base = process.env.VITE_BASE ?? "/";

// Content-Security-Policy só no build (o dev server precisa de scripts inline/websocket).
// GitHub Pages não permite cabeçalhos HTTP, então a política vai em <meta>.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://www.google.com",
  "frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const htmlCsp = (isBuild: boolean): Plugin => ({
  name: "html-csp",
  transformIndexHtml: (html) =>
    html.replace("%CSP%", isBuild ? `<meta http-equiv="Content-Security-Policy" content="${CSP}" />` : ""),
});

export default defineConfig(({ command }) => ({
  base,
  plugins: [
    svelte(),
    htmlCsp(command === "build"),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.png", "icons/*.svg"],
      manifest: {
        id: base,
        name: "Physique OS",
        short_name: "Physique",
        description: "Treino, dieta e evolução em um só lugar.",
        lang: "pt-BR",
        start_url: base,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#0b0c0e",
        theme_color: "#0b0c0e",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // O app inteiro é pré-cacheado com hash no nome: nunca mistura JS novo com HTML antigo.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: "es2022", sourcemap: false },
}));
