import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://learncoreskills.github.io/app/ in production (repo name "app"),
// but from the site root during local dev so `npm run dev` isn't awkward to use.
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/app/" : "/",
  plugins: [react()],
  optimizeDeps: {
    exclude: ["@learncoreskills/competency-model"],
  },
}));
