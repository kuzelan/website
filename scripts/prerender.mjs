import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

// Render the same JSX used by the client once, without starting an HTTP server.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { App } = await vite.ssrLoadModule("/src/App.jsx");
  const markup = renderToString(createElement(App));
  const file = new URL("../dist/client/index.html", import.meta.url);
  const html = await readFile(file, "utf8");
  const shell = '<div id="root"></div>';
  if (!html.includes(shell)) throw new Error("Missing React root in the compiled page");
  await writeFile(file, html.replace(shell, () => `<div id="root">${markup}</div>`));
} finally {
  await vite.close();
}
