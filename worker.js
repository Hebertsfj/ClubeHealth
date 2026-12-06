const profileFields = [
  "birth", "gender", "height", "weight", "cep",
  "street", "number", "neighborhood", "city", "state",
];

const states = new Set(
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ")
);

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function handleProfile(request, env) {
  if (request.method !== "GET" && request.method !== "PUT") {
    return new Response(null, {
      status: 405,
      headers: { Allow: "GET, PUT" },
    });
  }

  const authorization = request.headers.get("Authorization");
  if (!authorization || !/^Bearer \S+$/i.test(authorization)) {
    return json({ error: "Sessão obrigatória." }, 401);
  }

  const authResponse = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
    headers: {
      Authorization: authorization,
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
    },
  });

  if (authResponse.status === 401 || authResponse.status === 403) {
    return json({ error: "Sessão inválida ou expirada." }, 401);
  }

  if (!authResponse.ok) {
    return json({ error: "Não foi possível validar a sessão." }, 502);
  }

  const user = await authResponse.json();

  if (request.method === "GET") {
    const profile = await env.DB.prepare(`
      SELECT birth, gender, height, weight, cep,
             street, number, neighborhood, city, state
      FROM profiles
      WHERE id = ?
    `).bind(user.id).first();

    return json({ profile: profile ?? null });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Envie os dados do perfil em JSON." }, 400);
  }

  const profile = Object.fromEntries(profileFields.map((field) => [
    field,
    typeof body[field] === "string" ? body[field].trim() : "",
  ]));

  profile.state = profile.state.toUpperCase();
  const birthDate = new Date(`${profile.birth}T00:00:00Z`);
  const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(profile.birth)
    && Number.isFinite(birthDate.getTime())
    && birthDate.toISOString().slice(0, 10) === profile.birth
    && profile.birth >= "1900-01-01"
    && birthDate <= new Date();

  if (!validBirth || !/^\d{8}$/.test(profile.cep)
      || !profile.street || !profile.number || !profile.neighborhood
      || !profile.city || !states.has(profile.state)) {
    return json({ error: "Confira a data de nascimento, o CEP e o endereço." }, 400);
  }

  await env.DB.prepare(`
    INSERT INTO profiles (
      id, birth, gender, height, weight, cep,
      street, number, neighborhood, city, state
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      birth = excluded.birth,
      gender = excluded.gender,
      height = excluded.height,
      weight = excluded.weight,
      cep = excluded.cep,
      street = excluded.street,
      number = excluded.number,
      neighborhood = excluded.neighborhood,
      city = excluded.city,
      state = excluded.state
  `).bind(user.id, ...profileFields.map((field) => profile[field] || null)).run();

  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    try {
      if (pathname === "/api/profile") {
        return await handleProfile(request, env);
      }

      if (request.method === "GET" && pathname === "/api/health") {
        const result = await env.DB.prepare("SELECT 1 AS ok").first();
        return json(result);
      }

      if (pathname.startsWith("/api/")) {
        return json({ error: "Rota não encontrada." }, 404);
      }

      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("Erro no Worker:", error.message);
      return json({ error: "Erro interno ao processar a solicitação." }, 500);
    }
  },
};