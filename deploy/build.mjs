import { build } from "esbuild";
import { readFileSync as read, cpSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
const assets = {};
const options = {
  bundle: true,
  jsx: "automatic",
  loader: { ".js": "jsx" },
  alias: { "next/link": resolve("deploy/link.jsx") },
  minify: true,
  format: "esm",
  define: { "process.env.NODE_ENV": '"production"' },
};
function asset(key, mime, data) {
  assets[key] = [mime, Buffer.from(data).toString("base64")];
}
for (const name of readdirSync("public", { recursive: true })) {
  if (name.endsWith(".webp") || name.endsWith(".svg"))
    asset(
      "/" + name,
      name.endsWith(".svg") ? "image/svg+xml" : "image/webp",
      read("public/" + name),
    );
}
asset(
  "/font.woff2",
  "font/woff2",
  read(
    "node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2",
  ),
);
const client = await build({
  ...options,
  entryPoints: ["deploy/browser.jsx"],
  outfile: "app.js",
  write: false,
});
for (const f of client.outputFiles) {
  if (f.path.endsWith(".css"))
    asset(
      "/app.css",
      "text/css; charset=utf-8",
      "@font-face{font-family:Vazir;src:url(/font.woff2);font-weight:100 900;font-display:swap}:root{--vazir:Vazir}" +
        read("app/style.css", "utf8") +
        f.text,
    );
  else asset("/app.js", "application/javascript", f.contents);
}
await build({
  ...options,
  entryPoints: ["deploy/worker.jsx"],
  outfile: "dist/server/index.js",
  plugins: [
    {
      name: "assets",
      setup(ctx) {
        ctx.onResolve({ filter: /assets\.json$/ }, () => ({
          path: "assets",
          namespace: "inline",
        }));
        ctx.onLoad({ filter: /.*/, namespace: "inline" }, () => ({
          contents: JSON.stringify(assets),
          loader: "json",
        }));
      },
    },
  ],
});
cpSync("deploy/drizzle", "dist/drizzle", { recursive: true });
cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
