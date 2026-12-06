import React, {useEffect,useRef} from 'react';
import {View} from 'react-native';
import MapView, {Marker,Polyline} from 'react-native-maps';
import {C,S,T} from '../ui';

export default function RouteMap({segments,height,fit=false}){
 const map=useRef(null);
 const last=segments.at(-1)?.at(-1);
 const first=segments[0]?.[0];
 function position(){
  if(!last||!map.current)return;
  const path=segments.flat();
  if(fit&&path.length>1){
   map.current.fitToCoordinates(path,{edgePadding:{top:30,bottom:30,left:30,right:30},animated:false});
  }else{
   map.current.animateToRegion({...last,latitudeDelta:0.006,longitudeDelta:0.006},250);
  }
 }
 useEffect(position,[last,fit]);
 return <View style={[S.hero,S.center,{height,backgroundColor:C.card}]}>
  {first?<MapView ref={map} style={{width:'100%',height:'100%'}} onMapReady={position}
    initialRegion={{...first,latitudeDelta:0.006,longitudeDelta:0.006}}>
    {segments.map((segment,i)=>segment.length>1&&<Polyline key={i} coordinates={segment} strokeColor="#43cc4b" strokeWidth={5}/>)}
    <Marker coordinate={first} title="Início" pinColor="#40874a"/>
    {last!==first&&<Marker coordinate={last} title={fit?'Chegada':'Localização atual'} pinColor="#72d86a"/>}
  </MapView>:<T color={C.muted} center>O mapa aparece ao receber a posição do GPS.</T>}
 </View>;
}
