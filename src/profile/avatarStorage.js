import {backend} from '../auth';
import {readProfilePhoto} from './photo';

const bucket = 'profile-avatars';
const limit = 5 * 1024 * 1024;

export async function signedAvatar(path) {
  if (!path) return null;
  const {data, error} = await backend.storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function uploadAvatar(accountId, uri, onlyIfEmpty = false) {
  const file = await readProfilePhoto(uri, limit);
  const bytes = new Uint8Array(file);
  const {extension, contentType} = imageType(bytes);
  const path = accountId + '/' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + extension;
  const storage = backend.storage.from(bucket);
  const {error: uploadError} = await storage.upload(path, file, {contentType, upsert:false});
  if (uploadError) throw uploadError;

  const {data, error, status} = await backend.rpc('set_profile_avatar', {
    new_path: path,
    only_if_empty: onlyIfEmpty,
  });
  if (error) {
    if (status >= 400 && status < 500) await storage.remove([path]).catch(() => {});
    throw error;
  }
  const obsolete = data.path === path ? data.previous_path : path;
  if (obsolete && obsolete !== data.path) await storage.remove([obsolete]).catch(() => {});
  return data.path;
}

function imageType(bytes) {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return {extension:'jpg', contentType:'image/jpeg'};
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return {extension:'png', contentType:'image/png'};
  const signature = offset => String.fromCharCode(...bytes.slice(offset, offset + 4));
  if (signature(0) === 'RIFF' && signature(8) === 'WEBP') return {extension:'webp', contentType:'image/webp'};
  throw new Error('Escolha uma foto JPG, PNG ou WebP.');
}
