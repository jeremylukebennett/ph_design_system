import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // If this is served from a subpath, such as a GitHub Pages project page,
  // set `base` to that subpath. Hash routing preserves app routes, but built
  // asset URLs will 404 from a subpath unless Vite knows the deployment base.
  base: "/ph_design_system/",
  plugins: [react()]
});
