// Host-based routing for one Cloudflare Pages project.
// craftworks.kr / www.craftworks.kr / *.pages.dev -> company/
// <app>.craftworks.kr                             -> <app>/   (e.g. rhythmcast)
const APPS = new Set(["rhythmcast"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (host === "www.craftworks.kr") {
      url.hostname = "craftworks.kr";
      return Response.redirect(url.toString(), 301);
    }

    const sub = host.endsWith(".craftworks.kr") ? host.slice(0, -".craftworks.kr".length) : "";
    const folder = APPS.has(sub) ? sub : "company";
    const prefix = "/" + folder;

    const assetUrl = new URL(url);
    assetUrl.pathname = prefix + url.pathname;
    let res = await env.ASSETS.fetch(new Request(assetUrl, request));

    // Keep the folder prefix out of redirects (e.g. /en -> /en/).
    const loc = res.headers.get("Location");
    if (loc) {
      const l = new URL(loc, assetUrl);
      if (l.pathname.startsWith(prefix + "/") || l.pathname === prefix) {
        l.pathname = l.pathname.slice(prefix.length) || "/";
        l.hostname = url.hostname;
        const h = new Headers(res.headers);
        h.set("Location", l.pathname + l.search);
        res = new Response(res.body, { status: res.status, headers: h });
      }
    }

    if (res.status === 404) {
      const nf = await env.ASSETS.fetch(new Request(new URL("/company/404.html", url), request));
      return new Response(nf.body, { status: 404, headers: nf.headers });
    }
    return res;
  },
};
