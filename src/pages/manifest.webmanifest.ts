import type { APIRoute } from "astro";
import { withBase } from "../lib/url";

/** Web app manifest for add-to-home-screen (no service worker). */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: "Meal Blocks",
      short_name: "Blöcke",
      description: "Mahlzeiten aus Blöcken zusammenstellen.",
      lang: "de",
      start_url: withBase(),
      scope: withBase(),
      display: "standalone",
      // --color-surface (light), as in the icons.
      theme_color: "#fcfcf9",
      background_color: "#fcfcf9",
      icons: [
        { src: withBase("icon-192.png"), sizes: "192x192", type: "image/png" },
        { src: withBase("icon-512.png"), sizes: "512x512", type: "image/png" },
        {
          src: withBase("icon-maskable-512.png"),
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json" } },
  );
