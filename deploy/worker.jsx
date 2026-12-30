import { renderToString } from "react-dom/server.edge";
import { route, View } from "./view";
import { occupancy, api } from "./api";
import assets from "./assets.json";
export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      path = url.pathname;
    if (path === "/api/bookings")
      return api(req, env.DB, req.headers.get("oai-authenticated-user-id"));
    if (Object.hasOwn(assets, path)) {
      const [mime, data] = assets[path];
      return new Response(
        Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
        {
          headers: {
            "Content-Type": mime,
            "Cache-Control": "private,max-age=300",
          },
        },
      );
    }
    const { title, status } = route(path);
    const props = {
      path,
      service: url.searchParams.get("service"),
      initial: Date.now(),
      occupied: status || path === "/bookings" ? [] : await occupancy(env.DB),
    };
    const html = renderToString(<View {...props} />);
    return new Response(
      `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | سرویس‌فلو</title><link rel="stylesheet" href="/app.css?v=8b"></head><body><div id="app">${html}</div><script id="data" type="application/json">${JSON.stringify(props).replaceAll("<", "\\u003c")}</script><script type="module" src="/app.js?v=8"></script></body></html>`,
      {
        status: status || 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private,no-store",
        },
      },
    );
  },
};
