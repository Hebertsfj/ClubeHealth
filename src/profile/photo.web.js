import * as picker from 'expo-image-picker';

export async function pickProfilePhoto() {
  const result = await picker.launchImageLibraryAsync({mediaTypes:['images']});
  if (result.canceled || !result.assets?.[0]?.uri) return null;
  return resizeWebPhoto(result.assets[0].uri);
}

export async function deleteProfilePhoto() {}

function resizeWebPhoto(uri) {
  return new Promise((resolve, reject) => {
    const image = new globalThis.Image();
    image.onload = () => {
      const side = Math.min(image.naturalHeight, image.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.min(400, side);
      const context = canvas.getContext('2d');
      if (!context || !side) return reject(new Error('Não foi possível ler a foto.'));
      context.drawImage(image, (image.naturalWidth-side)/2, (image.naturalHeight-side)/2, side, side, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    image.onerror = () => reject(new Error('Não foi possível ler a foto.'));
    image.src = uri;
  });
}


export async function readProfilePhoto(uri, limit) {
  const image = await (await fetch(uri)).blob();
  if (image.size > limit) throw new Error('A foto deve ter no máximo 5 MB.');
  return image.arrayBuffer();
}
