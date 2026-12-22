import React,{useState} from 'react';
import {View} from 'react-native';
import {runnerLevel} from './activity/levels';
import ProfilePhoto from './profile/ProfilePhoto';
import {Body,C,Item,S,Stats,T,Tabs} from './ui';

const months=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set'];
const bars=[35,56,31,43,31,58,78,58,29];
export function Profile({user,changeAvatar,notice}){
 const [tab,setTab]=useState('Resumo');
 return <Body style={{paddingTop:13,gap:12}}>
 <View style={S.row}><ProfilePhoto uri={user.avatarUri} onChange={changeAvatar} notice={notice}/><View style={{gap:3}}><T size={22} bold>{user.name||'Marden'}</T><T size={12} color={C.muted}>@{user.name?user.name.toLowerCase().replace(/\s/g,''):'mardenrun'}</T></View></View>
 <Stats items={[[user.saved?'125':'124','Atividades'],['1.284','Seguidores'],['598','Seguindo']]}/>
 <View style={{height:1,backgroundColor:C.line}}/>
 <Tabs items={['Resumo','Estatísticas','Conquistas']} value={tab} onChange={setTab}/>
 {tab!=='Conquistas'?<><T bold size={16}>{tab==='Resumo'?'Seu progresso':'Estatísticas de corrida'}</T><View style={S.row}>{[['Semana',user.saved?'23,6 km':'18,4 km'],['Mês','62,7 km'],['Ano','412 km']].map(([label,value])=><View key={label} style={[S.card,{flex:1,padding:8}]}><T size={10} color={C.muted}>{label}</T><T bold>{value}</T></View>)}</View>
 <View accessibilityLabel="Gráfico de distância mensal" style={[S.between,{alignItems:'flex-end',height:120,gap:2,paddingHorizontal:4}]}>{months.map((month,i)=><View key={month} style={[S.fill,{alignItems:'center',gap:5}]}><View style={{height:82,width:6,backgroundColor:'#182720',borderRadius:4,justifyContent:'flex-end'}}><View style={{height:bars[i]-3,width:6,backgroundColor:i===6?C.green:'#60b76b',borderRadius:4}}/></View><T size={9} color={C.muted}>{month}</T></View>)}</View></>:<><Item icon="shield-star" title={'Nível '+runnerLevel(user.runningProgress).name} box/></>}
 </Body>;
}
