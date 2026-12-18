import React, {useState} from 'react';
import {Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import Svg, {Circle, Path, Rect} from 'react-native-svg';

export const C = {bg:'#080e0d', card:'#121a19', line:'#293533', text:'#f5f7f6', muted:'#aebbb7', green:'#91fc84', deep:'#1b3822', red:'#ff5258'};
export const S = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  center:{alignItems:'center',justifyContent:'center'},
  card:{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:12,padding:12},
  fill:{flex:1}, stack:{gap:8},
  input:{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:9,paddingHorizontal:12,minHeight:43,color:C.text,fontSize:14,flex:1},
  hero:{overflow:'hidden',borderRadius:12,borderWidth:1,borderColor:C.line},
});
export function T({children,size=14,bold=false,color=C.text,center=false,style}) {
  return <Text style={[{fontSize:size,fontWeight:bold?'700':'400',color,textAlign:center?'center':'left'},style]}>{children}</Text>;
}
export function Icon({name,size=21,color=C.text}) {return <MaterialCommunityIcons name={name} size={size} color={color}/>;}
export function Btn({label,onPress,kind='green',style,icon}) {
  const dark=kind==='green'||kind==='white'||kind==='red';
  const bg={green:C.green,white:'#edf0ef',outline:'transparent',gray:'#494e51',red:C.red,blue:'#226df6',black:'#080a09'}[kind];
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[{backgroundColor:bg,minHeight:46,borderRadius:28,borderWidth:kind==='outline'||kind==='black'?1:0,borderColor:kind==='black'?'#56605d':'#659d63',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9,opacity:pressed?.75:1},style]}>{icon&&<Icon name={icon} color={dark?'#071109':C.text}/>}<T bold size={14} color={dark?'#071109':C.text}>{label}</T></Pressable>;
}
export function Header({title,back,action}) {
  return <View style={[S.between,{minHeight:45,marginBottom:5}]}><View style={{width:35}}>{back&&<Pressable accessibilityLabel="Voltar" onPress={back} hitSlop={10}><Icon name="chevron-left" size={26}/></Pressable>}</View><T size={17} bold center>{title}</T><View style={{width:35,alignItems:'flex-end'}}>{action}</View></View>;
}
export function Body({children,style,scroll=true}) {
  return scroll?<ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[{paddingHorizontal:17,paddingBottom:16,flexGrow:1,gap:10},style]}>{children}</ScrollView>:<View style={[{flex:1,paddingHorizontal:17,gap:10},style]}>{children}</View>;
}
export function Bar({value,color=C.green,style}) {return <View style={[{height:7,backgroundColor:'#26302e',borderRadius:8,overflow:'hidden'},style]}><View style={{width:Math.min(100,Math.max(0,value))+'%',height:'100%',borderRadius:8,backgroundColor:color}}/></View>;}
export function Tabs({items,value,onChange}) {return <View style={[S.row,{gap:4,padding:3,backgroundColor:'#121a19',borderRadius:9}]}>{items.map(item=><Pressable key={item} accessibilityRole="tab" accessibilityState={{selected:item===value}} onPress={()=>onChange(item)} style={{flex:1,backgroundColor:item===value?C.green:'#192220',borderRadius:6,paddingVertical:8,paddingHorizontal:2}}><T center bold={item===value} size={items.length>3?10:12} color={item===value?'#102111':C.text}>{item}</T></Pressable>)}</View>;}
export function Field({placeholder,label,secure=false,style,...props}) {
  const [hidden,setHidden]=useState(secure);
  return <View style={[{gap:5},style]}>{label&&<T size={12} bold>{label}</T>}<View style={S.row}><TextInput accessibilityLabel={label||placeholder} placeholder={placeholder} placeholderTextColor="#8f9d99" secureTextEntry={hidden} style={[S.input,secure&&{paddingRight:45}]} {...props}/>{secure&&<Pressable accessibilityLabel={hidden?'Mostrar senha':'Ocultar senha'} style={{position:'absolute',right:12}} onPress={()=>setHidden(!hidden)}><Icon size={18} name={hidden?'eye-outline':'eye-off-outline'}/></Pressable>}</View></View>;
}
export function Item({icon,title,sub,end,onPress,selected=false,tint=C.green,box=false,style}) {
 const content=<><View style={[S.center,{width:box?40:30,height:box?40:30,borderRadius:8,backgroundColor:box?tint+'30':'transparent'}]}>{typeof icon==='string'?<Icon name={icon} color={tint}/>:icon}</View><View style={{flex:1,gap:2}}><T bold size={13}>{title}</T>{sub&&<T size={11} color={C.muted}>{sub}</T>}</View>{end}</>;
 const styles=[S.card,S.row,{paddingVertical:8,paddingHorizontal:8},selected&&{borderColor:C.green,backgroundColor:C.deep},style];
 return onPress?<Pressable accessibilityRole="button" onPress={onPress} style={styles}>{content}</Pressable>:<View style={styles}>{content}</View>;
}
export function Brand({size=34}) {
 return <View style={[S.row,{gap:8,justifyContent:'center'}]}><Svg width={size*1.17} height={size*1.10} viewBox="0 0 70 64"><Path fill={C.green} d="M1 62L67 1L65 62L44 48Z"/></Svg><T bold size={size*.76} style={{lineHeight:size*.72,letterSpacing:.2}}>CLUBE{'\n'}HEALTH</T></View>;
}
export const photos = {cover:require('../assets/cover.jpg'),sunset:require('../assets/sunset.jpg'),event:require('../assets/event.jpg'),shirt:require('../assets/shirt.jpg'),cap:require('../assets/cap.jpg'),bottle:require('../assets/bottle.jpg'),sock:require('../assets/sock.jpg'),avatar:require('../assets/avatar.jpg'),julia:require('../assets/julia.jpg'),rafael:require('../assets/rafael.jpg')};
export function Avatar({size=34,person=0,uri}) {return <View style={{width:size,height:size,borderRadius:size/2,overflow:'hidden',backgroundColor:['#435c46','#986f55','#5d6d81','#36344b'][person%4]}}><Image source={uri?{uri}:[photos.avatar,photos.julia,photos.rafael][person%3]} style={{width:'100%',height:'100%',transform:[{scale:1+(person%3)*.12}]}}/></View>;}
export function PhotoCard({source,children,height=122,style}) {
 return <ImageBackground source={source} imageStyle={{width:"100%",height:"100%"}} style={[S.hero,{minHeight:height,justifyContent:'flex-end'},style]}><View style={{backgroundColor:'#06100c82',padding:12,gap:4}}>{children}</View></ImageBackground>;
}
export function RunMap({dark=false,route=false,height=152}) {
 const ground=dark?'#151e21':'#deded3', block=dark?'#1e292b':'#cecebc', road=dark?'#3e494b':'#faf8f0';
 return <View accessibilityLabel="Mapa ilustrativo da atividade" style={[S.hero,{height,backgroundColor:ground}]}><Svg width="100%" height="100%" viewBox="0 0 360 155" preserveAspectRatio="xMidYMid slice">
 <Rect width="360" height="155" fill={ground}/><Path d="M0 1H130L161 19L107 54L20 70Z M259 96L344 67L360 96V155H247Z" fill={block}/>
 <Path d="M177 -10Q174 34 213 52T279 72T378 115" fill="none" stroke={dark?'#263b42':'#a8c6cd'} strokeWidth="13"/>
 {Array.from({length:15},(_,i)=><Path key={i} d={'M'+(i*27-50)+' -10l65 69 -16 38 61 69 M-10 '+(i*15-45)+'l118 -28 71 23 66 -33 130 24'} stroke={road} opacity={i%3===0?1:.48} strokeWidth={i%3===0?1.7:.7} fill="none"/>)}
 {route?<><Path d="M98 130L76 111L114 82L157 56L189 49L230 23L244 41" stroke={dark?C.green:'#49ac4c'} strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round"/><Circle cx="98" cy="130" r="7" stroke={C.green} strokeWidth="3" fill={ground}/></>:<><Circle cx="180" cy="81" r="17" fill="#7df77a66"/><Circle cx="180" cy="81" r="7" fill="#164326" stroke={C.green} strokeWidth="3"/></>}
 </Svg></View>;
}
export function Stats({items}) {return <View style={[S.between,{gap:3}]}>{items.map(([v,l])=><View key={l} style={[S.fill,{gap:3}]}><T size={19} center bold>{v}</T><T size={10} center color={C.muted}>{l}</T></View>)}</View>;}
