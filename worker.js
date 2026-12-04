export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (request.method === "GET" && pathname === "/api/health") {
      const result = await env.DB.prepare("SELECT 1 AS ok").first();
      return Response.json(result);
    }

    return env.ASSETS.fetch(request);
  },
};