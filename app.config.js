module.exports = ({config}) => ({
  ...config,
  plugins: [
    ...(config.plugins || []),
    ['expo-image-picker', {
      photosPermission: 'O Clube Health usa suas fotos para atualizar a imagem do perfil.',
      cameraPermission: 'O Clube Health usa a câmera para tirar sua foto de perfil.',
      microphonePermission: false,
    }],
    ['expo-location', {
      locationWhenInUsePermission: 'O Clube Health usa sua localização para registrar o percurso da corrida.',
    }],
  ],
});
