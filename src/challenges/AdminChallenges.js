import React,{useRef,useState} from 'react';
import {Image} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {Body,Btn,C,Field,Header,S,T} from '../ui';
import {challengeToday,parseDate,publishChallenge} from './api';

const mask=value=>value.replace(/\D/g,'').slice(0,8).replace(/^(\d{2})(\d)/,'$1/$2').replace(/^(\d{2}\/\d{2})(\d)/,'$1/$2');

export default function AdminChallenges({isAdmin,back,go,notice}){
 const [name,setName]=useState('');
 const [start,setStart]=useState('');
 const [end,setEnd]=useState('');
 const [description,setDescription]=useState('');
 const [image,setImage]=useState(null);
 const [saving,setSaving]=useState(false);
 const busy=useRef(false);

 async function pick(){
  try{
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],base64:true,quality:0.8});
   if(result.canceled)return;
   const asset=result.assets[0];
   if(!asset?.base64)throw new Error('Não foi possível ler a foto.');
   const prefix=asset.base64.slice(0,12);
   const mimeType=prefix.startsWith('/9j/')?'image/jpeg':prefix.startsWith('iVBOR')?'image/png':prefix.startsWith('UklGR')&&atob(asset.base64.slice(0,16)).slice(8,12)==='WEBP'?'image/webp':null;
   if(!mimeType)throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
   if(asset.base64.length>6990508)throw new Error('A imagem deve ter no máximo 5 MB.');
   setImage({...asset,mimeType});
  }catch(error){
   notice('Imagem do desafio',error.message);
  }
 }

 async function save(){
  if(busy.current)return;
  const startsOn=parseDate(start),endsOn=parseDate(end);
  if(!name.trim()||!description.trim()||!startsOn||!endsOn||!image){
   notice('Confira os campos','Informe nome, datas válidas, descrição e imagem.');
   return;
  }
  if(endsOn<startsOn){
   notice('Confira as datas','A data de fim precisa ser igual ou posterior à data de início.');
   return;
  }
  if(endsOn<challengeToday()){
   notice('Confira as datas','A data de fim não pode estar no passado.');
   return;
  }
  busy.current=true;
  setSaving(true);
  try{
   await publishChallenge({name:name.trim(),startsOn,endsOn,description:description.trim(),image});
   go('challenges');
   if(startsOn>challengeToday())notice('Desafio agendado','O cartão aparecerá na data de início.');
  }catch(error){
   notice('Não foi possível salvar',error.message);
  }finally{
   busy.current=false;
   setSaving(false);
  }
 }

 return <Body>
  <Header title="Administração" back={back}/>
  {isAdmin?<>
   <T bold size={22}>Criar desafio</T>
   <Field label="Nome do desafio" placeholder="Nome" value={name} onChangeText={setName} maxLength={100}/>
   <Field label="Data de início" placeholder="DD/MM/AAAA" value={start} onChangeText={value=>setStart(mask(value))} keyboardType="numeric" maxLength={10}/>
   <Field label="Data de fim" placeholder="DD/MM/AAAA" value={end} onChangeText={value=>setEnd(mask(value))} keyboardType="numeric" maxLength={10}/>
   <Field label="Descrição do desafio" placeholder="Descreva o desafio" value={description} onChangeText={setDescription} maxLength={1500} multiline/>
   {image&&<Image accessibilityLabel="Prévia da imagem do desafio" source={{uri:image.uri}} style={[S.hero,{width:'100%',height:155}]}/>}
   <Btn label={image?'Trocar imagem':'Escolher imagem'} kind="outline" onPress={pick}/>
   <Btn label={saving?'Salvando…':'Salvar desafio'} onPress={save}/>
  </>:<T color={C.muted} center>Acesso reservado a administradores.</T>}
 </Body>;
}
