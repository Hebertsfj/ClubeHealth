import React,{useRef,useState} from 'react';
import {Modal,Platform,Pressable,StyleSheet,View} from 'react-native';
import {Avatar,C,Icon,Item,S,T} from '../ui';
import {pickProfilePhoto} from './photo';
import ProfileCamera from './ProfileCamera';

export default function ProfilePhoto({uri,onChange,notice}){
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [cameraOpen,setCameraOpen]=useState(false);
 const selecting=useRef(false);
 const pendingIOSPick=useRef(null);

 function choose(camera){
  if(Platform.OS==='ios'){pendingIOSPick.current=camera;setOpen(false);}
  else select(camera);
 }
 function afterDismiss(){
  const camera=pendingIOSPick.current;
  pendingIOSPick.current=null;
  if(camera!==null)select(camera);
 }

 async function select(camera,capturedPhoto){
  if(selecting.current)return;
  if(camera&&Platform.OS==='web'&&!capturedPhoto){setOpen(false);setCameraOpen(true);return;}
  selecting.current=true;
  setCameraOpen(false);
  setOpen(false);
  setBusy(true);
  try{
   const photo=capturedPhoto||await pickProfilePhoto(camera);
   if(photo){
    await onChange(photo);
   }
  }catch(error){
   const missingNative=/native module|ExponentImagePicker|ExpoFileSystem/i.test(error.message||'');
   notice('Não foi possível trocar a foto',missingNative?'Atualize o build do aplicativo para usar a câmera e a galeria.':error.message);
  }finally{
   selecting.current=false;
   setBusy(false);
  }
 }

 return <>
  <Pressable accessibilityRole="button" accessibilityLabel="Trocar foto de perfil" accessibilityState={{disabled:busy}}
    onHoverIn={()=>setHovered(true)} onHoverOut={()=>setHovered(false)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
    onPress={()=>setOpen(true)} disabled={busy} style={styles.avatar}>
   {({pressed})=><>
    <Avatar size={66} uri={uri}/>
    {(hovered||focused||pressed)&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,S.center,styles.overlay]}>
     <Icon name="pencil" size={23}/>
    </View>}
    {Platform.OS!=='web'&&!(hovered||focused||pressed)&&<View pointerEvents="none" style={[S.center,styles.badge]}>
     <Icon name="pencil" size={12}/>
    </View>}
   </>}
  </Pressable>
  <Modal visible={open} transparent animationType="fade" onDismiss={afterDismiss} onRequestClose={()=>setOpen(false)}>
   <View style={styles.backdrop}>
    <Pressable accessibilityLabel="Cancelar" style={StyleSheet.absoluteFill} onPress={()=>setOpen(false)}/>
    <View accessibilityViewIsModal style={[S.card,styles.panel]}>
     <T size={20} bold>Trocar foto de perfil</T>
     <Item icon="camera-outline" title="Tirar foto" onPress={()=>choose(true)}/>
     <Item icon="image-outline" title="Escolher da galeria" onPress={()=>choose(false)}/>
     <Item icon="close" title="Cancelar" onPress={()=>setOpen(false)}/>
    </View>
   </View>
  </Modal>
  {cameraOpen&&<ProfileCamera onCancel={()=>setCameraOpen(false)} onCapture={(photo)=>select(true,photo)}/>}
 </>;
}

const styles=StyleSheet.create({
 avatar:{width:66,height:66,borderRadius:33,overflow:'hidden',cursor:'pointer'},
 overlay:{backgroundColor:'rgba(128,128,128,0.62)'},
 badge:{position:'absolute',width:20,height:20,borderRadius:10,right:3,bottom:3,backgroundColor:'#394341'},
 backdrop:{flex:1,backgroundColor:'#0009',justifyContent:'center',alignItems:'center',padding:18},
 panel:{width:'100%',maxWidth:360,gap:10,backgroundColor:C.bg,padding:16},
});
