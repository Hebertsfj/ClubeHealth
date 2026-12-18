import React from 'react';
import {Pressable,View} from 'react-native';
import {Btn,C,PhotoCard,S,T} from '../ui';
import {displayDate} from './api';

export default function ChallengeCard({challenge,onOpen,onEnroll}){
 const banner=<PhotoCard source={{uri:challenge.image}} height={155} style={{borderWidth:0,borderRadius:0}}>
  <T bold size={21}>{challenge.name}</T>
  <T size={12}>{displayDate(challenge.starts_on)} a {displayDate(challenge.ends_on)}</T>
 </PhotoCard>;
 if(onOpen)return <Pressable accessibilityRole="button" onPress={onOpen} style={S.hero}>{banner}</Pressable>;
 return <View style={S.hero}>
  {banner}
  <View style={{padding:12,gap:10,backgroundColor:C.card}}>
   <T>{challenge.description}</T>
   {challenge.enrolled?<T color={C.green} bold center>Inscrição confirmada</T>:<Btn label="Inscrever-se" onPress={onEnroll}/>}
  </View>
 </View>;
}
