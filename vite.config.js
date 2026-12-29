import { cpSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  // Preserve the same paths in Live Server and in the deployable folder.
  publicDir: false,
  plugins: [
    {
      name: "mapa-local-data",
      writeBundle({ dir }) {
        cpSync("public", dir + "/public", { recursive: true });
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: ["index.html", "mapoteca.html", "webgis.html", "plugins.html"],
    },
  },
});
