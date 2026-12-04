import { createClient } from 'npm:@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {headers, status});

export function authenticated(handler: (req: Request, userId: string) => Promise<Response>) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, {headers, status: 204});
    if (req.method !== 'POST') return json({error: 'Método indisponível.'}, 405);
    const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return json({error: 'Faça login para continuar.'}, 401);
    try {
      const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
        auth: {persistSession: false, autoRefreshToken: false},
      });
      const {data, error} = await client.auth.getUser(token);
      if (error || !data.user) return json({error: 'Sessão inválida.'}, 401);
      return await handler(req, data.user.id);
    } catch {
      return json({error: 'Serviço temporariamente indisponível.'}, 503);
    }
  };
}
