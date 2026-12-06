import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const profileApiUrl = process.env.EXPO_PUBLIC_PROFILE_API_URL?.trim();

export const backend = url && key
  ? createClient(url, key, {
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    })
  : null;

function redirect() {
  if (Platform.OS === 'web') {
    return new URL('/?auth=callback', window.location.origin).href;
  }

  return Linking.createURL('auth-callback', { scheme: 'clubehealth' });
}

export function requireBackend() {
  if (!backend) {
    throw new Error('Configure a URL e a chave pública do Supabase no arquivo .env.');
  }

  return backend;
}

export async function emailAuth({ login, name, email, password }) {
  const client = requireBackend();
  const result = login
    ? await client.auth.signInWithPassword({ email, password })
    : await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: redirect(),
        },
      });

  if (result.error) throw result.error;

  return result.data.session;
}

let callbackCode;
let callbackResult;

export async function completeCallback(link) {
  if (!link || !backend) return null;

  const parsed = new URL(link);
  const isCallback =
    parsed.pathname.endsWith('/auth-callback') ||
    parsed.host === 'auth-callback' ||
    parsed.searchParams.get('auth') === 'callback';

  if (!isCallback) return null;

  const hash = new URLSearchParams(parsed.hash.slice(1));
  const error =
    parsed.searchParams.get('error_description') ||
    hash.get('error_description');

  if (error) throw new Error(error);

  const code = parsed.searchParams.get('code');
  if (!code) return null;

  if (callbackCode !== code) {
    callbackCode = code;
    callbackResult = backend.auth.exchangeCodeForSession(code).then(({ data, error }) => {
      if (error) throw error;
      return data.session;
    });
  }

  return callbackResult;
}

export async function socialAuth(provider) {
  const client = requireBackend();
  const callback = redirect();
  const scopes = {
    google: process.env.EXPO_PUBLIC_GOOGLE_BIRTHDAY === 'true'
      ? 'https://www.googleapis.com/auth/user.birthday.read'
      : undefined,
    facebook: process.env.EXPO_PUBLIC_FACEBOOK_BIRTHDAY === 'true'
      ? 'user_birthday'
      : undefined,
  };

  const { data, error } = await client.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: callback,
      skipBrowserRedirect: Platform.OS !== 'web',
      scopes: scopes[provider],
    },
  });

  if (error) throw error;
  if (Platform.OS === 'web') return null;

  const result = await WebBrowser.openAuthSessionAsync(data.url, callback);
  if (result.type !== 'success') return null;

  return completeCallback(result.url);
}

export function displayBirth(value) {
  if (typeof value !== 'string') return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value.split('-').reverse().join('/');
  }

  const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return '';

  const [, month, day, year] = match;
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
}

export function isoBirth(value) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value || '')) return null;

  const [day, month, year] = value.split('/');
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);

  const valid =
    Number(year) >= 1900 &&
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso &&
    date.getTime() <= Date.now();

  return valid ? iso : null;
}

async function requestProfile(session, method, profile) {
  if (!profileApiUrl) {
    throw new Error('Configure EXPO_PUBLIC_PROFILE_API_URL no arquivo .env.');
  }

  if (!session?.access_token) {
    throw new Error('Sua sessão expirou. Entre novamente.');
  }

  const endpoint = `${profileApiUrl.replace(/\/+$/, '')}/api/profile`;
  const headers = {
    Authorization: `Bearer ${session.access_token}`,
    Accept: 'application/json',
  };

  if (method === 'PUT') {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    body: method === 'PUT' ? JSON.stringify(profile) : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Falha ao acessar o perfil (${response.status}).`);
  }

  return data;
}

export async function loadProfile(session) {
  const data = await requestProfile(session, 'GET');

  if (!data || !Object.prototype.hasOwnProperty.call(data, 'profile')) {
    throw new Error('O Worker retornou uma resposta inesperada ao carregar o perfil.');
  }

  const { user } = session;
  const metadata = user.user_metadata || {};
  const name = metadata.full_name || metadata.name || user.email?.split('@')[0] || '';

  if (data.profile) {
    return {
      completed: true,
      profile: { ...data.profile, birth: displayBirth(data.profile.birth), name },
    };
  }

  const provider = user.app_metadata?.provider;
  const isSocial = provider === 'google' || provider === 'facebook';
  const rawBirth = metadata.birthdate || metadata.birthday;
  const isIso = /^\d{4}-\d{2}-\d{2}$/.test(rawBirth || '');
  let birth = isIso || isSocial ? displayBirth(rawBirth) : '';

  if (!isoBirth(birth) && session.provider_token && isSocial) {
    const result = await requireBackend().functions.invoke('social-birthday', {
      body: { provider, accessToken: session.provider_token },
      timeout: 5500,
    }).catch(() => null);

    birth = displayBirth(result?.data?.birthday);
  }

  return { completed: false, profile: { name, birth: isoBirth(birth) ? birth : '' } };
}

export async function saveProfile(form) {
  const birth = isoBirth(form.birth);
  if (!birth) throw new Error('Informe uma data de nascimento válida.');

  const one = (field) => String(form[field] ?? '').trim();
  const { data, error } = await requireBackend().auth.getSession();
  if (error) throw error;

  const result = await requestProfile(data.session, 'PUT', {
    birth,
    gender: form.gender || null,
    height: one('height') || null,
    weight: one('weight') || null,
    cep: one('cep').replace(/\D/g, ''),
    street: one('street'),
    number: one('number'),
    neighborhood: one('neighborhood'),
    city: one('city'),
    state: one('state').toUpperCase(),
  });

  if (result?.ok !== true) {
    throw new Error('O Worker não confirmou que o perfil foi salvo.');
  }
}

export async function lookupCep(cep) {
  const { data, error } = await requireBackend().functions.invoke('cep', {
    body: { cep },
    timeout: 18000,
  });

  if (error) {
    const details = await error.context?.json?.().catch(() => null);
    throw new Error(details?.error || 'Consulta aos Correios indisponível.');
  }

  return data;
}