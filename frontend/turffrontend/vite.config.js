import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from "vite-plugin-pwa";

const FALLBACK_APP_NAME = "Book Your Slot";

/**
 * The installed app's name (home-screen label, splash screen, app switcher) comes from
 * the web manifest, which browsers read when the app is installed. We fill it with the
 * turf name the admin set in Settings (GET /api/venue), fetched when the site is built.
 *
 * Order: VITE_APP_NAME (manual override) → turf name from the backend → generic fallback.
 * After renaming the turf in the admin, redeploy this site so new installs pick it up.
 */
async function resolveAppName(env) {
  const override = env.VITE_APP_NAME?.trim();
  if (override) return override;

  const apiUrl = (env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
  try {
    const res = await fetch(`${apiUrl}/venue`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const name = (await res.json())?.venue?.name?.trim();
    if (name) return name;
    throw new Error("venue has no name");
  } catch (error) {
    console.warn(
      `[pwa] Could not read the turf name from ${apiUrl}/venue (${error.message}); ` +
      `installing as "${FALLBACK_APP_NAME}". Set VITE_APP_NAME to override.`
    );
    return FALLBACK_APP_NAME;
  }
}

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const appName = await resolveAppName(env);

  return {
    server: {
      allowedHosts: ['a30b-2409-40f2-4b-1333-594d-9cd3-e649-23af.ngrok-free.app'],
    },
    plugins: [
      tailwindcss(), react(),
      {
        // Same name for the tab title and the iOS "Add to Home Screen" label before JS runs.
        name: "turf-app-name",
        transformIndexHtml: (html) => html.replaceAll("%APP_NAME%", escapeHtml(appName)),
      },
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["favicon.svg", "apple-touch-icon.png"],

        devOptions: {
          enabled: true,
          // type: "module",
        },

        manifest: {
          id: "/",
          name: appName,
          // Launcher label; Android/iOS shorten it themselves if it doesn't fit.
          short_name: appName,
          description: `Book time slots at ${appName}.`,
          theme_color: "#101715",
          background_color: "#101715",
          display: "standalone",
          start_url: "/",
          scope: "/",
          orientation: "portrait",

          icons: [
            {
              src: "/pwa-icon-192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any"
            },
            {
              src: "/pwa-icon-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any"
            },
            {
              // Full-bleed version so Android can crop it to circles/squircles.
              src: "/pwa-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable"
            }
          ]
        }
      })],
  };
})
