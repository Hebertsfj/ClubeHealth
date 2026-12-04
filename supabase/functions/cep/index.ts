import { authenticated, json } from '../_shared/http.ts';

const base = Deno.env.get('CORREIOS_API_BASE_URL') || 'https://api.correios.com.br';
let cached: {token: string; expiresAt: number} | undefined;
let refreshing: Promise<string> | undefined;

async function issueToken() {
  const user = Deno.env.get('CORREIOS_USERNAME');
  const code = Deno.env.get('CORREIOS_ACCESS_CODE');
  const contract = Deno.env.get('CORREIOS_CONTRACT');
  const dr = Deno.env.get('CORREIOS_CONTRACT_DR');
  if (!user || !code || !contract) throw new Error('Configure o contrato dos Correios.');
  const result = await fetch(base+'/token/v1/autentica/contrato', {
    method: 'POST',
    headers: {'Authorization': 'Basic '+btoa(user+':'+code), 'Content-Type': 'application/json'},
    body: JSON.stringify({numero: contract, ...(dr ? {dr: Number(dr)} : {})}),
    signal: AbortSignal.timeout(6500),
  });
  if (!result.ok) throw new Error('Falha na autenticação dos Correios.');
  const data = await result.json();
  if (typeof data.token !== 'string' || !data.token) throw new Error('Token inválido.');
  const jwtPayload = data.token.split('.')[1];
  const expiry = Date.parse(data.expiraEm || '');
  let expiresAt = Number.isFinite(expiry) ? expiry : Date.now()+5*60*1000;
  if (jwtPayload) {
    try {
      const claims = JSON.parse(atob(jwtPayload.replace(/-/g, '+').replace(/_/g, '/')));
      if (Number.isFinite(claims.exp)) expiresAt = claims.exp*1000;
    } catch { /* Usa o vencimento informado na resposta. */ }
  }
  cached = {token: data.token, expiresAt};
  return data.token;
}

function token() {
  if (cached && cached.expiresAt > Date.now()+60_000) return Promise.resolve(cached.token);
  refreshing ??= issueToken().finally(() => { refreshing = undefined; });
  return refreshing;
}

Deno.serve(authenticated(async (req) => {
  const body = await req.json().catch(() => null);
  const cep = body?.cep;
  if (typeof cep !== 'string' || !/^\d{8}$/.test(cep)) return json({error: 'Informe um CEP com oito dígitos.'}, 400);
  const query = async () => fetch(base+'/cep/v2/enderecos/'+cep, {
    headers: {Authorization: 'Bearer '+await token(), Accept: 'application/json'},
    signal: AbortSignal.timeout(6500),
  });
  let result = await query();
  if (result.status === 401) {
    cached = undefined;
    result = await query();
  }
  if (result.status === 404) return json({error: 'CEP não encontrado.'}, 404);
  if (!result.ok) return json({error: 'Consulta aos Correios indisponível.'}, 502);
  const data = await result.json();
  return json({
    cep, street: data.logradouro || '', neighborhood: data.bairro || '',
    city: data.localidade || '', state: data.uf || '',
  });
}));
