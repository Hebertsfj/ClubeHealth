import {captureRef,releaseCapture} from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

export async function shareCard(ref) {
  if(!await Sharing.isAvailableAsync())throw new Error('O compartilhamento de imagens está indisponível neste aparelho.');
  const uri=await captureRef(ref,{format:'png',width:1080,height:1350,result:'tmpfile'});
  try{
    await Sharing.shareAsync(uri,{mimeType:'image/png',UTI:'public.png',dialogTitle:'Compartilhar corrida'});
  }finally{
    // O app de destino pode abrir o arquivo depois que o seletor fecha.
    setTimeout(()=>releaseCapture(uri),60000);
  }
}
