import React, {useEffect,useRef} from 'react';
import {View} from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {C,S,T} from '../ui';

export default function RouteMap({segments,height,fit=false}){
 const container=useRef(null);
 const layers=useRef(null);
 const last=segments.at(-1)?.at(-1);
 const hasPosition=Boolean(last);

 useEffect(()=>{
  if(!hasPosition||!container.current)return;
  const map=L.map(container.current,{scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
   maxZoom:19,
  }).addTo(map);
  layers.current={map,track:L.layerGroup().addTo(map)};
  return ()=>{layers.current=null;map.remove();};
 },[hasPosition]);

 useEffect(()=>{
  if(!last||!layers.current)return;
  const {map,track}=layers.current;
  const coordinates=segments.map(segment=>segment.map(({latitude,longitude})=>[latitude,longitude]));
  const bounds=L.latLngBounds(coordinates.flat());
  track.clearLayers();
  L.polyline(coordinates,{color:'#43cc4b',weight:5}).addTo(track);
  L.circleMarker(coordinates[0][0],{radius:6,color:'#367c41',fillColor:'#91fc84',fillOpacity:1}).addTo(track);
  L.circleMarker([last.latitude,last.longitude],{radius:5,color:'#1a7131',fillColor:'#91fc84',fillOpacity:1}).addTo(track);
  if(fit&&!bounds.getNorthEast().equals(bounds.getSouthWest()))map.fitBounds(bounds,{padding:[25,25],maxZoom:17});
  else map.setView([last.latitude,last.longitude],map.getZoom()??16,{animate:false});
 },[segments,fit,last]);

 return <View style={[S.hero,S.center,{height,backgroundColor:C.card}]}>
  {hasPosition?<div ref={container} style={{width:'100%',height:'100%',zIndex:0}}/>:<T color={C.muted} center>O mapa aparece ao receber a posição do GPS.</T>}
 </View>;
}
