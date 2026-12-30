const SCRIPT_UPSTREAM = "https://cloud.umami.is/script.js";
const SEND_UPSTREAM = "https://gateway.umami.is/api/send";

const ALLOWED_ORIGINS = new Set([
  "https://blog.rollroll.me",
  "https://rollroll.me",
  "https://research.rollroll.me",
]);

function corsHeaders(request: Request): Headers {
  const headers = new Headers();
  const origin = request.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  headers.set("Vary", "Origin");
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, x-umami-cache");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

async function handleScript(request: Request, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default;
  const cacheKey = new Request(SCRIPT_UPSTREAM, { method: "GET" });

  let cached = await cache.match(cacheKey);
  if (cached) {
    if (request.method === "HEAD") {
      return new Response(null, { status: cached.status, headers: cached.headers });
    }
    return cached;
  }

  const upstream = await fetch(SCRIPT_UPSTREAM, {
    cf: { cacheEverything: true, cacheTtl: 3600 },
  });

  if (!upstream.ok) {
    console.error(JSON.stringify({ event: "script_upstream_error", status: upstream.status }));
    return new Response("Upstream script unavailable", { status: 502 });
  }

  const headers = new Headers(upstream.headers);
  headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  headers.set("Content-Type", "application/javascript; charset=utf-8");
  headers.delete("set-cookie");
  headers.delete("age");

  const response = new Response(upstream.body, {
    status: upstream.status,
    headers,
  });

  ctx.waitUntil(cache.put(cacheKey, response.clone()));

  if (request.method === "HEAD") {
    return new Response(null, { status: response.status, headers });
  }
  return response;
}

async function handleSend(request: Request): Promise<Response> {
  const forwardHeaders = new Headers();
  for (const name of ["content-type", "user-agent", "accept-language", "x-umami-cache", "origin", "referer"]) {
    const val = request.headers.get(name);
    if (val) forwardHeaders.set(name, val);
  }

  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) {
    forwardHeaders.set("x-forwarded-for", clientIp);
    forwardHeaders.set("x-client-ip", clientIp);
  }

  try {
    const upstream = await fetch(SEND_UPSTREAM, {
      method: "POST",
      headers: forwardHeaders,
      body: request.body,
    });

    const responseHeaders = corsHeaders(request);
    const upstreamType = upstream.headers.get("content-type");
    if (upstreamType) responseHeaders.set("Content-Type", upstreamType);

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "send_upstream_error",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return new Response(JSON.stringify({ error: "Upstream unavailable" }), {
      status: 502,
      headers: {
        ...Object.fromEntries(corsHeaders(request).entries()),
        "Content-Type": "application/json",
      },
    });
  }
}

export default {
  async fetch(request: Request, _env: unknown, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/p.js" && (request.method === "GET" || request.method === "HEAD")) {
      return handleScript(request, ctx);
    }

    if (pathname === "/api/send") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders(request) });
      }
      if (request.method === "POST") {
        return handleSend(request);
      }
    }

    return new Response("Not Found", { status: 404 });
  },
} satisfies ExportedHandler;
