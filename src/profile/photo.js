export async function pickProfilePhoto(camera) {
  const picker = await import('expo-image-picker');
  const options = {mediaTypes:['images'], allowsEditing:true, aspect:[1,1], quality:0.75};
  if (camera) {
    const permission = await picker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Permita o acesso à câmera nas configurações do aparelho.');
  }
  const result = await (camera ? picker.launchCameraAsync(options) : picker.launchImageLibraryAsync(options));
  if (result.canceled) return null;
  const asset = result.assets?.[0];
  if (!asset?.uri) return null;
  const {File, Paths} = await import('expo-file-system');
  const original = new File(asset.uri);
  const extension = original.extension || '.jpg';
  const stored = new File(Paths.document, 'avatar-' + Date.now() + extension);
  original.copy(stored);
  return stored.uri;
}

export async function deleteProfilePhoto(uri) {
  if (!uri?.startsWith('file:')) return;
  try {
    const {File} = await import('expo-file-system');
    const file = new File(uri);
    if (file.name.startsWith('avatar-') && file.exists) file.delete();
  } catch {
    // A falha ao limpar a foto antiga não impede a troca.
  }
}

export async function readProfilePhoto(uri, limit) {
  const {File} = await import('expo-file-system');
  const file = new File(uri);
  if (file.size > limit) throw new Error('A foto deve ter no máximo 5 MB.');
  return file.arrayBuffer();
}
