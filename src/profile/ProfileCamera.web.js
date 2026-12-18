import React,{useEffect,useRef,useState} from 'react';
import {Modal,View} from 'react-native';
import {Btn,C,S,T} from '../ui';

export default function ProfileCamera({onCancel,onCapture}) {
  const video=useRef(null);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    let active=true;
    let stream;
    async function start(){
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw new Error();
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
        if(!active){stream.getTracks().forEach(track=>track.stop());return;}
        video.current.srcObject=stream;
      }catch{
        if(active)setError('Não foi possível acessar a câmera. Confira a permissão no navegador ou escolha uma foto da galeria.');
      }
    }
    start();
    return ()=>{active=false;stream?.getTracks().forEach(track=>track.stop());};
  },[]);

  function capture(){
    const {videoWidth,videoHeight}=video.current;
    const side=Math.min(videoWidth,videoHeight);
    if(!side)return;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=Math.min(400,side);
    canvas.getContext('2d').drawImage(video.current,(videoWidth-side)/2,(videoHeight-side)/2,side,side,0,0,canvas.width,canvas.height);
    onCapture(canvas.toDataURL('image/jpeg',0.82));
  }

  return <Modal visible transparent onRequestClose={onCancel}>
    <View style={[S.center,{flex:1,backgroundColor:'#000a',padding:18}]}>
      <View accessibilityViewIsModal style={[S.card,{width:'100%',maxWidth:360,gap:10}]}>
        <T size={20} bold>Tirar foto</T>
        {error?<T color={C.muted}>{error}</T>:
          <video ref={video} autoPlay muted playsInline onLoadedData={()=>setReady(true)}
            style={{width:'100%',aspectRatio:'1',objectFit:'cover',backgroundColor:'#101615',borderRadius:8}}/>}
        {ready&&!error&&<Btn label="Capturar" onPress={capture}/>}
        <Btn label="Cancelar" kind="outline" onPress={onCancel}/>
      </View>
    </View>
  </Modal>;
}
