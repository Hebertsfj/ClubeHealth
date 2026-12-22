import React,{useEffect,useRef,useState} from 'react';
import {Image,Modal,ScrollView,View} from 'react-native';
import {deleteProfilePhoto,pickProfilePhoto} from '../profile/photo';
import {Brand,Btn,C,S,Stats,T} from '../ui';
import {shareCard} from './shareCard';

export default function ShareWorkout({stats,onClose,notice}){
 const card=useRef(null);
 const locked=useRef(false);
 const [photo,setPhoto]=useState(null);
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);

 useEffect(()=>()=>{deleteProfilePhoto(photo);},[photo]);

 async function choose(){
  if(locked.current)return;
  locked.current=true;
  try{
   const uri=await pickProfilePhoto(false);
   if(uri){setReady(false);setPhoto(uri);}
  }catch(error){notice('Foto da corrida',error.message);}
  finally{locked.current=false;}
 }

 async function share(){
  if(!ready||locked.current)return;
  locked.current=true;
  setBusy(true);
  try{await shareCard(card,photo,stats);}
  catch(error){notice('Não foi possível compartilhar',error.message);}
  finally{locked.current=false;setBusy(false);}
 }

 return <Modal visible transparent onRequestClose={onClose} animationType="fade">
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[S.center,{flexGrow:1,padding:20,backgroundColor:'#000b'}]}>
   <View accessibilityViewIsModal style={[S.card,{width:'100%',maxWidth:360,gap:12}]}>
    <T bold size={20}>Compartilhar corrida</T>
    {photo&&<View ref={card} collapsable={false} style={{width:'100%',aspectRatio:4/5,overflow:'hidden',backgroundColor:'#102119'}}>
     <Image source={{uri:photo}} onLoad={()=>setReady(true)} resizeMode="cover"
      style={{position:'absolute',width:'100%',height:'100%'}}/>
     <View style={{position:'absolute',top:14,left:13,backgroundColor:'#07120e99',borderRadius:8,padding:8}}><Brand size={27}/></View>
     <View style={{position:'absolute',bottom:0,left:0,right:0,backgroundColor:'#07120edc',padding:12}}>
      <Stats items={[[stats.distance+' km','Distância'],[stats.pace,'Pace / km'],[stats.time,'Tempo total']]}/>
     </View>
    </View>}
    <Btn label={photo?'Trocar foto':'Escolher foto'} kind="outline" onPress={choose}/>
    {ready&&<Btn label={busy?'Preparando…':'Compartilhar imagem'} onPress={share}/>}
    <Btn label="Fechar" kind="outline" onPress={onClose}/>
   </View>
  </ScrollView>
 </Modal>;
}
