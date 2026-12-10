function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
      try {
        const result = await env.DB.prepare("SELECT 1 AS ok").first();
        return json({
          status: result && result.ok === 1 ? "ok" : "degraded",
          database: "connected",
          environment: env.APP_ENV || "unknown",
          product: "Business Studio"
        });
      } catch (error) {
        return json({
          status: "error",
          database: "unavailable",
          environment: env.APP_ENV || "unknown",
          message: "The database health check failed."
        }, 503);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "This API route is not available yet.", code: "NOT_IMPLEMENTED" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
