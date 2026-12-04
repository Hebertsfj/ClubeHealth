import { authenticated, json } from '../_shared/http.ts';

function toDate(day: number, month: number, year: number) {
  if (!Number.isInteger(year) || year < 1900 || year > new Date().getUTCFullYear()) return null;
  const date = new Date(Date.UTC(year, month-1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month-1 || date.getUTCDate() !== day || date.getTime() > Date.now()) return null;
  return date.toISOString().slice(0,10);
}

Deno.serve(authenticated(async (req) => {
  const {provider, accessToken} = await req.json().catch(() => ({}));
  if (typeof accessToken !== 'string' || !accessToken || accessToken.length > 8192) return json({birthday: null});
  const headers = {Authorization: 'Bearer '+accessToken};
  const signal = AbortSignal.timeout(4500);
  if (provider === 'google') {
    const response = await fetch('https://people.googleapis.com/v1/people/me?personFields=birthdays', {headers, signal});
    if (!response.ok) return json({birthday: null});
    const data = await response.json();
    for (const item of data.birthdays || []) {
      const {day, month, year} = item.date || {};
      const birthday = toDate(day, month, year);
      if (birthday) return json({birthday});
    }
  }
  if (provider === 'facebook') {
    const version = Deno.env.get('FACEBOOK_GRAPH_VERSION') || 'v24.0';
    const response = await fetch('https://graph.facebook.com/'+version+'/me?fields=birthday', {headers, signal});
    if (!response.ok) return json({birthday: null});
    const data = await response.json();
    const [month,day,year] = String(data.birthday || '').split('/').map(Number);
    return json({birthday: toDate(day, month, year)});
  }
  return json({birthday: null});
}));
