import React,{useEffect,useRef,useState} from 'react';
import {BackHandler,Pressable,View} from 'react-native';
import {randomUUID} from 'expo-crypto';
import {runnerLevel} from './activity/levels';
import {recordRun} from './activity/storage';
import ShareWorkout from './activity/ShareWorkout';
import RouteMap from './activity/RouteMap';
import {weightInKg,workoutStats} from './activity/metrics';
import ChallengeCard from './challenges/ChallengeCard';
import {useRun} from './activity/useRun';
import {addWorkout,totalsForWeek,weekKey,weeklyDuration} from './activity/weekly';
import {Avatar,Body,Btn,C,Header,Icon,S,Stats,T} from './ui';

export function Home({go,user,notice,challenges}){
 const [week,setWeek]=useState(()=>weekKey());
 useEffect(()=>{
  const timer=setInterval(()=>setWeek(weekKey()),15000);
  return ()=>clearInterval(timer);
 },[]);
 const totals=totalsForWeek(user.runTotals,week);
 const level=runnerLevel(user.runningProgress);
 const shortcuts=[['run','Iniciar atividade','start'],['trophy-outline','Desafios','challenges'],['chart-bar','Ranking','ranking'],['gift-outline','Benefícios','benefits']];
 return <Body style={{paddingTop:10,gap:15}}>
 <View style={[S.row,{marginBottom:5}]}><Pressable onPress={()=>go('profile')}><Avatar size={42} uri={user.avatarUri}/></Pressable><View style={S.fill}><T size={18} bold>Olá, {user.name?.split(' ')[0]||'Marden'}!</T><T size={11} color={C.muted}>Bora buscar mais hoje?</T></View><Pressable accessibilityLabel="Notificações" onPress={()=>notice('Notificações','Você está em dia.')}><Icon name="bell-outline" color={C.green}/></Pressable><Pressable accessibilityLabel="Perfil" onPress={()=>go('profile')}><Icon name="fingerprint" color={C.green}/></Pressable></View>
 <View style={[S.card,S.stack]}><T bold size={12}>Semana Atual</T><Stats items={[[kilometers(totals.meters)+' km','Distância'],[weeklyDuration(totals.elapsedMs),'Tempo'],[String(totals.count),'Atividades']]}/></View>
 <Pressable onPress={()=>go('levels')} style={[S.card,S.row]}><Icon name="shield-star" size={42} color={level.color}/><View style={[S.fill,{gap:4}]}><T size={10} color={C.muted}>Seu nível</T><T bold color={level.color}>{level.name}</T><T size={11} color={C.muted}>Média das últimas 10 atividades</T></View><Icon name="chevron-right" size={18}/></Pressable>
 <View style={[S.between,{alignItems:'flex-start'}]}>{shortcuts.map(([icon,label,route])=><Pressable key={route} onPress={()=>go(route)} style={[S.fill,{alignItems:'center',gap:5}]}><View style={[S.center,{width:47,height:47,borderRadius:12,borderColor:'#32523b',borderWidth:1,backgroundColor:'#101b15'}]}><Icon name={icon} color={C.green}/></View><T size={10} center>{label}</T></Pressable>)}</View>
 {challenges.length>0&&<T size={16} bold>Desafios do clube</T>}
 {challenges.map(challenge=><ChallengeCard key={challenge.id} challenge={challenge} onOpen={()=>go('challenges')}/>)}
 </Body>;
}
const kilometers=(meters)=>(meters/1000).toFixed(2).replace('.',',');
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

export function Start({go,back,user,update,notice,accountId}){
 const {workout,start,pause,finish}=useRun();
 const pendingRun=useRef(null);
 const savingRun=useRef(false);
 const [saving,setSaving]=useState(false);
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
 async function end(){
  if(savingRun.current||!inProgress)return;
  savingRun.current=true;
  setSaving(true);
  try{
   if(!pendingRun.current){
    const id=accountId?randomUUID():null;
    const workout=finish();
    const finishedAt=new Date();
    pendingRun.current={id,workout,finishedAt};
   }
   const {workout,finishedAt}=pendingRun.current;
   const progress=accountId?await recordRun(pendingRun.current):null;
   update(previous=>({
    runTotals:addWorkout(previous.runTotals,workout,finishedAt),
    runningProgress:progress||previous.runningProgress,
   }));
   const totalMs=Math.max(workout.elapsedMs,finishedAt.getTime()-workout.startedAt);
   go('summary',{workout,totalMs,weight,usesReferenceWeight:profileWeight===null});
  }catch(error){
   notice('Não foi possível registrar a atividade',error.message||'Tente salvar novamente.');
  }finally{
   savingRun.current=false;
   setSaving(false);
  }
 }
 const gpsIssue=workout.gps==='denied'||workout.gps==='unavailable';
 const status=workout.status==='finished'?'Corrida encerrada.':workout.status==='paused'&&!gpsIssue?'Corrida pausada.':gpsText[workout.gps];
 const help=()=>notice('Corrida','Mantenha a tela da corrida aberta para registrar o percurso. O pace usa o tempo ativo e a distância registrada.');
 return <Body style={{gap:16}}>
 <Header title="Corrida" back={backAction} action={<Action label="Sobre o GPS" icon="timer-outline" onPress={help}/>}/>
 <T color={C.green} center bold>{status}</T>
 <T size={48} center bold={inProgress}>{stats.time}</T>
 <Metrics stats={stats}/>
 <RouteMap segments={workout.segments} height={inProgress?242:195}/>
 {inProgress?
  <View style={S.row}>
   {workout.status!=='finished'&&<Btn label={pending?'Aguarde…':active?'Pausar':'Retomar'} kind="gray" style={[S.fill,{borderRadius:12}]} onPress={active?pause:start}/>}
   <Btn label={saving?'Salvando…':pendingRun.current?'Tentar salvar':'Finalizar'} kind="red" style={[S.fill,{borderRadius:12}]} onPress={end}/>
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

export function Summary({go,back,params,user,notice}){
 const [sharing,setSharing]=useState(false);
 const {workout,weight,usesReferenceWeight,totalMs}=params;
 if(!workout)return <Body>
  <Header title="Atividade" back={back}/>
  <T center color={C.muted}>Finalize uma corrida para ver o resumo.</T>
  <Btn label="Iniciar atividade" onPress={()=>go('start')}/>
 </Body>;
 const stats=workoutStats(workout,weight);
 const date=new Date(workout.startedAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
 const totalStats=workoutStats({...workout,elapsedMs:totalMs??workout.elapsedMs},weight);
 return <Body style={{paddingTop:10,gap:12}}>
 <View style={S.row}><View style={[S.center,{backgroundColor:C.green,width:43,height:43,borderRadius:12}]}><Icon name="check" size={30} color="#102413"/></View><View><T bold size={17}>Atividade concluída!</T><T color={C.muted} size={12}>{date}</T></View></View>
 <RouteMap segments={workout.segments} height={202} fit/>
 <View style={S.row}><Avatar size={32} uri={user.avatarUri}/><View style={S.fill}><T bold>Corrida</T></View></View>
 <View style={[S.card,{gap:15}]}>
  <Stats items={[[stats.distance+' km','Distância'],[totalStats.time,'Tempo total'],[totalStats.pace,'Pace médio']]}/>
  <Stats items={[[stats.calories,'Calorias estimadas (kcal)']]}/>
 </View>
 {usesReferenceWeight&&<T color={C.muted} size={12}>Estimativa com peso de referência de 70 kg.</T>}
 <Btn label="Compartilhar" onPress={()=>setSharing(true)}/>
 {sharing&&<ShareWorkout stats={totalStats} onClose={()=>setSharing(false)} notice={(title,message)=>{setSharing(false);notice(title,message);}}/>}
 <Btn label="Voltar para o início" style={{borderRadius:12}} onPress={()=>go('home')}/>
 </Body>;
}
