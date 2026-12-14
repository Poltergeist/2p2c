// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://poltergeist.github.io",
  base: "/2p2c",
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
