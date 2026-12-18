import React,{useEffect,useRef} from 'react';
import {BackHandler,Pressable,Share,View} from 'react-native';
import RouteMap from './activity/RouteMap';
import {clock,weightInKg,workoutStats} from './activity/metrics';
import {useRun} from './activity/useRun';
import {Avatar,Bar,Body,Btn,C,Header,Icon,PhotoCard,S,Stats,T,photos} from './ui';

export function Home({go,user,notice}){
 const totals=user.runTotals;
 const week=totals?.week===currentWeek()?totals:null;
 const shortcuts=[['run','Iniciar atividade','start'],['trophy-outline','Desafios','challenges'],['chart-bar','Ranking','ranking'],['gift-outline','Benefícios','benefits']];
 return <Body style={{paddingTop:10,gap:15}}>
 <View style={[S.row,{marginBottom:5}]}><Pressable onPress={()=>go('profile')}><Avatar size={42} uri={user.avatarUri}/></Pressable><View style={S.fill}><T size={18} bold>Olá, {user.name?.split(' ')[0]||'Marden'}!</T><T size={11} color={C.muted}>Bora buscar mais hoje?</T></View><Pressable accessibilityLabel="Notificações" onPress={()=>notice('Notificações','Você está em dia.')}><Icon name="bell-outline" color={C.green}/></Pressable><Pressable accessibilityLabel="Perfil" onPress={()=>go('profile')}><Icon name="fingerprint" color={C.green}/></Pressable></View>
 <View style={[S.card,S.stack]}><T bold size={12}>Semana Atual</T><Stats items={[[week?kilometers(week.meters)+' km':totals?'0,00 km':'18,4 km','Distância'],[week?clock(week.elapsedMs):totals?'00:00:00':'3h12','Tempo'],[week?String(week.count):totals?'0':'4','Atividades']]}/></View>
 <Pressable onPress={()=>go('levels')} style={[S.card,S.row]}><Icon name="shield-half-full" size={42} color="#d0d5db"/><View style={[S.fill,{gap:4}]}><T size={10} color={C.muted}>Seu nível</T><T bold>SILVER</T><Bar value={62}/><T size={11} style={{textAlign:'right'}}>1.240 / 2.000 pts</T></View></Pressable>
 <View style={[S.between,{alignItems:'flex-start'}]}>{shortcuts.map(([icon,label,route])=><Pressable key={route} onPress={()=>go(route)} style={[S.fill,{alignItems:'center',gap:5}]}><View style={[S.center,{width:47,height:47,borderRadius:12,borderColor:'#32523b',borderWidth:1,backgroundColor:'#101b15'}]}><Icon name={icon} color={C.green}/></View><T size={10} center>{label}</T></Pressable>)}</View>
 <Pressable onPress={()=>go('challenges')}><PhotoCard source={photos.sunset} height={155}><T bold size={12}>DESAFIO DO MÊS</T><T bold size={20}>100K SEPTEMBER</T><T color={C.green} size={12}>Vamos juntos?</T></PhotoCard></Pressable>
 </Body>;
}
const kilometers=(meters)=>(meters/1000).toFixed(2).replace('.',',');
function currentWeek(){
 const date=new Date();
 date.setDate(date.getDate()-(date.getDay()+6)%7);
 return date.toLocaleDateString('sv-SE');
}
const gpsText={
 idle:'Toque no Play para iniciar o GPS.',
 searching:'Buscando sua localização…',
 ready:'GPS pronto',
 weak:'Sinal de GPS fraco. Buscando uma posição mais precisa…',
 denied:'Permita o acesso à localização nas configurações do dispositivo e tente novamente.',
 unavailable:'Localização indisponível. Confira o GPS do dispositivo e tente novamente.',
};
function Action({label,icon,onPress}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}>
 <Icon name={icon} color={C.green}/>
 </Pressable>;
}
function Metrics({stats}){
 return <Stats items={[[stats.distance,'Distância (km)'],[stats.pace,'Pace médio'],[stats.calories,'Calorias (kcal)']]}/>;
}

export function Start({go,back,user,notice}){
 const {workout,start,pause,finish}=useRun();
 const profileWeight=weightInKg(user.weight);
 const weight=profileWeight??70;
 const stats=workoutStats(workout,weight);
 const active=workout.status==='running';
 const pending=workout.status==='requesting';
 const inProgress=workout.startedAt!==null;
 const backAction=()=>{
  if(inProgress)notice('Corrida em andamento','Finalize a atividade para ver o resumo.');
  else back();
 };
 useEffect(()=>{
  if(!inProgress)return;
  const listener=BackHandler.addEventListener('hardwareBackPress',()=>{backAction();return true;});
  return ()=>listener.remove();
 },[inProgress]);
 function end(){
  const result=finish();
  go('summary',{workout:result,weight,usesReferenceWeight:profileWeight===null});
 }
 const gpsIssue=workout.gps==='denied'||workout.gps==='unavailable';
 const status=workout.status==='paused'&&!gpsIssue?'Corrida pausada.':gpsText[workout.gps];
 const help=()=>notice('Corrida','Mantenha a tela da corrida aberta para registrar o percurso. O pace usa o tempo ativo e a distância registrada.');
 return <Body style={{gap:16}}>
 <Header title="Corrida" back={backAction} action={<Action label="Sobre o GPS" icon="timer-outline" onPress={help}/>}/>
 <T color={C.green} center bold>{status}</T>
 <T size={48} center bold={inProgress}>{stats.time}</T>
 <Metrics stats={stats}/>
 <RouteMap segments={workout.segments} height={inProgress?242:195}/>
 {inProgress?
  <View style={S.row}>
   <Btn label={pending?'Aguarde…':active?'Pausar':'Retomar'} kind="gray" style={[S.fill,{borderRadius:12}]} onPress={active?pause:start}/>
   <Btn label="Finalizar" kind="red" style={[S.fill,{borderRadius:12}]} onPress={end}/>
  </View>:
  <View style={[S.center,{paddingVertical:2}]}>
   <Pressable accessibilityRole="button" accessibilityLabel="Iniciar corrida" accessibilityState={{disabled:pending}} disabled={pending} onPress={start}
    style={[S.center,{height:70,width:70,borderRadius:35,backgroundColor:C.green,opacity:pending?.65:1}]}>
    <Icon name={pending?'crosshairs-gps':'play'} size={37} color="#09150b"/>
   </Pressable>
  </View>}
 {profileWeight===null&&<T size={11} center color={C.muted}>Calorias estimadas com peso de referência de 70 kg.</T>}
 </Body>;
}

export const Running=Start;

export function Summary({go,back,params,user,update,notice}){
 const saved=useRef(false);
 const {workout,weight,usesReferenceWeight}=params;
 if(!workout)return <Body>
  <Header title="Atividade" back={back}/>
  <T center color={C.muted}>Finalize uma corrida para ver o resumo.</T>
  <Btn label="Iniciar atividade" onPress={()=>go('start')}/>
 </Body>;
 const stats=workoutStats(workout,weight);
 const date=new Date(workout.startedAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 function save(){
  if(saved.current)return;
  saved.current=true;
  const week=currentWeek();
  const previous=user.runTotals?.week===week?user.runTotals:{meters:0,elapsedMs:0,count:0};
  update({runTotals:{
   week,meters:previous.meters+workout.meters,elapsedMs:previous.elapsedMs+workout.elapsedMs,count:previous.count+1,
  }});
  go('home');
 }
 async function share(){
  try{
   await Share.share({message:'Corrida · '+stats.distance+' km · '+stats.time+' · '+stats.pace+' min/km'});
  }catch{
   notice('Corrida',stats.distance+' km · '+stats.time);
  }
 }
 return <Body style={{paddingTop:10,gap:12}}>
 <View style={S.row}><View style={[S.center,{backgroundColor:C.green,width:43,height:43,borderRadius:12}]}><Icon name="check" size={30} color="#102413"/></View><View><T bold size={17}>Atividade concluída!</T><T color={C.muted} size={12}>{date}</T></View></View>
 <RouteMap segments={workout.segments} height={202} fit/>
 <View style={S.row}><Avatar size={32} uri={user.avatarUri}/><View style={S.fill}><T bold>Corrida</T></View><Action label="Compartilhar corrida" icon="share-variant-outline" onPress={share}/></View>
 <View style={[S.card,{gap:15}]}>
  <Stats items={[[stats.distance+' km','Distância'],[stats.time,'Tempo ativo'],[stats.pace,'Pace médio']]}/>
  <Stats items={[[stats.calories,'Calorias estimadas (kcal)']]}/>
 </View>
 {usesReferenceWeight&&<T color={C.muted} size={12}>Estimativa com peso de referência de 70 kg.</T>}
 <Btn label="Salvar" style={{borderRadius:12}} onPress={save}/>
 </Body>;
}
