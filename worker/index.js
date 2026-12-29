// Entry point of both Workers. SITE_ROLE in the Wrangler config decides what each one serves:
// "public" is the website, "admin" is only the dashboard.
import openNext from "../.open-next/worker.js";

const under = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

/** Shows the app's own 404 page to people, and a short answer to everything else. */
function notFound(request, env, ctx, page) {
  if (request.method === "GET" && request.headers.get("accept")?.includes("text/html")) {
    return openNext.fetch(new Request(new URL(page, request.url), request), env, ctx);
  }
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}

/**
 * Cloudflare's image resizing fails now and then when a page asks for many pictures at once.
 * Then the original picture is sent, so visitors never see a broken image.
 */
async function resizedImage(request, url, env, ctx) {
  const fallback = request.clone();
  try {
    const response = await openNext.fetch(request, env, ctx);
    if (response.status < 500) return response;
    console.warn("Image resizing failed", response.status, url.search);
  } catch (error) {
    console.warn("Image resizing failed", String(error), url.search);
  }
  const source = url.searchParams.get("url") ?? "";
  const target = new URL(source, url);
  if (!source.startsWith("/") || target.origin !== url.origin) {
    return new Response("Not found", { status: 404 });
  }
  const original = await env.ASSETS.fetch(new Request(target, { headers: fallback.headers }));
  const response = new Response(original.body, original);
  // Kept only briefly, so the smaller version is used next time.
  response.headers.set("Cache-Control", "public, max-age=300");
  return response;
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isAdminSite = env.SITE_ROLE === "admin";
    // Decoded and lowercased, so an encoded or differently cased path cannot slip past.
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname).toLowerCase().replace(/\/{2,}/g, "/");
    } catch {
      return notFound(request, env, ctx, isAdminSite ? "/admin/not-found" : "/not-found");
    }
    const isAdminPath = under(pathname, "/admin") || under(pathname, "/api/admin");

    if (isAdminSite) {
      if (pathname === "/") return Response.redirect(new URL("/admin", url).href, 302);
      if (pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n");
      const allowed =
        isAdminPath || ["/media", "/_next", "/cdn-cgi"].some((base) => under(pathname, base));
      if (!allowed) return notFound(request, env, ctx, "/admin/not-found");
    } else if (isAdminPath) {
      return notFound(request, env, ctx, "/not-found");
    }
    if (pathname === "/_next/image") return resizedImage(request, url, env, ctx);
    return openNext.fetch(request, env, ctx);
  },
};

export default worker;
