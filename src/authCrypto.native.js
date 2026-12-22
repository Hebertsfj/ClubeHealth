import {CryptoDigestAlgorithm,digest,getRandomValues} from 'expo-crypto';

// Supabase PKCE precisa de aleatoriedade segura e SHA-256 no ambiente nativo.
const crypto = globalThis.crypto ?? (globalThis.crypto = {});

crypto.getRandomValues ??= getRandomValues;

if (typeof crypto.subtle?.digest !== 'function') {
  const subtle = crypto.subtle ?? (crypto.subtle = {});
  subtle.digest = (algorithm, data) => {
    const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
    if (name.toUpperCase() !== 'SHA-256') {
      return Promise.reject(new Error('Algoritmo de hash indisponível no aplicativo.'));
    }
    return digest(CryptoDigestAlgorithm.SHA256, data);
  };
}
