import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Built output is pushed to the public learncoreskills/distrib repo (this repo, learncoreskills/app,
// stays private) and served from https://learncoreskills.github.io/distrib/ in production —
// but from the site root during local dev so `npm run dev` isn't awkward to use.
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/distrib/" : "/",
  plugins: [react()],
  optimizeDeps: {
    exclude: [
      "@learncoreskills/competency-model",
      "@learncoreskills/plugin-engine",
      "@learncoreskills/mastery-engine",
      "@learncoreskills/mental-addition",
      "@learncoreskills/profiles",
    ],
  },
}));
