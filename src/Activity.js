import React,{useEffect,useRef,useState} from 'react';
import {Pressable,View} from 'react-native';
import {Avatar,Bar,Body,Btn,C,Header,Icon,PhotoCard,RunMap,S,Stats,T,photos} from './ui';

export function Home({go,user,notice}){
 const shortcuts=[['run','Iniciar atividade','start'],['trophy-outline','Desafios','challenges'],['chart-bar','Ranking','ranking'],['gift-outline','Benefícios','benefits']];
 return <Body style={{paddingTop:10,gap:15}}>
 <View style={[S.row,{marginBottom:5}]}><Pressable onPress={()=>go('profile')}><Avatar size={42}/></Pressable><View style={S.fill}><T size={18} bold>Olá, {user.name?.split(' ')[0]||'Marden'}!</T><T size={11} color={C.muted}>Bora buscar mais hoje?</T></View><Pressable accessibilityLabel="Notificações" onPress={()=>notice('Notificações','Você está em dia.')}><Icon name="bell-outline" color={C.green}/></Pressable><Pressable accessibilityLabel="Perfil" onPress={()=>go('profile')}><Icon name="fingerprint" color={C.green}/></Pressable></View>
 <View style={[S.card,S.stack]}><T bold size={12}>Semana Atual</T><Stats items={[[user.saved?'23,6 km':'18,4 km','Distância'],['3h12','Tempo'],[user.saved?'5':'4','Atividades']]}/></View>
 <Pressable onPress={()=>go('levels')} style={[S.card,S.row]}><Icon name="shield-half-full" size={42} color="#d0d5db"/><View style={[S.fill,{gap:4}]}><T size={10} color={C.muted}>Seu nível</T><T bold>SILVER</T><Bar value={62}/><T size={11} style={{textAlign:'right'}}>1.240 / 2.000 pts</T></View></Pressable>
 <View style={[S.between,{alignItems:'flex-start'}]}>{shortcuts.map(([icon,label,route])=><Pressable key={route} onPress={()=>go(route)} style={[S.fill,{alignItems:'center',gap:5}]}><View style={[S.center,{width:47,height:47,borderRadius:12,borderColor:'#32523b',borderWidth:1,backgroundColor:'#101b15'}]}><Icon name={icon} color={C.green}/></View><T size={10} center>{label}</T></Pressable>)}</View>
 <Pressable onPress={()=>go('challenges')}><PhotoCard source={photos.sunset} height={155}><T bold size={12}>DESAFIO DO MÊS</T><T bold size={20}>100K SEPTEMBER</T><T color={C.green} size={12}>Vamos juntos?</T></PhotoCard></Pressable>
 </Body>;
}
const format=(value)=>String(value).padStart(2,'0');
const clock=(seconds)=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(format).join(':');
const menu=(name,action)=> <Pressable accessibilityLabel={name} onPress={action} hitSlop={8}><Icon name={name} color={C.green}/></Pressable>;
export function Start({go,back,notice}){
 return <Body style={{gap:16}}>
 <Header title="Corrida" back={back} action={menu('timer-outline',()=>notice('Corrida','Cronômetro em modo de demonstração.'))}/>
 <T color={C.green} center bold>GPS pronto{'\n'}Boa atividade!</T>
 <T size={48} center>00:00:00</T>
 <Stats items={[[ '0,00','Distância (km)'],['0’00”','Pace médio'],['0','Calorias (kcal)']]}/>
 <RunMap height={195}/>
 <View style={[S.between,{paddingHorizontal:10}]}><Pressable accessibilityLabel="Opções de corrida" onPress={()=>notice('Corrida','Percurso ilustrativo de Vitória, ES.')} style={[S.center,{height:46,width:46,borderWidth:1,borderColor:C.line,borderRadius:23}]}><Icon name="timer-outline"/></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Iniciar corrida" onPress={()=>go('running')} style={[S.center,{height:70,width:70,borderRadius:35,backgroundColor:C.green}]}><Icon name="play" size={37} color="#09150b"/></Pressable><Pressable accessibilityLabel="Mapa" onPress={()=>notice('Mapa','O mapa e o trajeto são ilustrativos.')} style={[S.center,{height:46,width:46,borderWidth:1,borderColor:C.line,borderRadius:23}]}><Icon name="map-outline"/></Pressable></View>
 </Body>;
}
export function Running({go,back,notice}){
 const [seconds,setSeconds]=useState(1714),[paused,setPaused]=useState(false);
 const origin=useRef(Date.now()-1714000);
 useEffect(()=>{if(paused)return;const interval=setInterval(()=>setSeconds(Math.floor((Date.now()-origin.current)/1000)),250);return()=>clearInterval(interval);},[paused]);
 function toggle(){if(paused)origin.current=Date.now()-seconds*1000;setPaused(!paused);}
 return <Body style={{gap:16}}>
 <Header title="Corrida" back={back} action={menu('share-variant-outline',()=>notice('Atividade','Finalize para visualizar o resumo.'))}/>
 <T color={C.green} center bold>GPS  <Icon name="signal" size={16} color={C.green}/></T>
 <T size={48} center bold>{clock(seconds)}</T>
 <Stats items={[[ '5,21','Distância (km)'],['5’29”','Pace médio'],['412','Calorias (kcal)']]}/>
 <RunMap dark route height={242}/>
 <View style={S.row}><Btn label={paused?'Retomar':'Pausar'} kind="gray" style={[S.fill,{borderRadius:12}]} onPress={toggle}/><Btn label="Finalizar" kind="red" style={[S.fill,{borderRadius:12}]} onPress={()=>go('summary',{seconds})}/></View>
 </Body>;
}
export function Summary({go,params,update,notice}){
 const time=clock(params.seconds??1714);
 return <Body style={{paddingTop:10,gap:12}}>
 <View style={S.row}><View style={[S.center,{backgroundColor:C.green,width:43,height:43,borderRadius:12}]}><Icon name="check" size={30} color="#102413"/></View><View><T bold size={17}>Atividade concluída!</T><T color={C.muted} size={12}>12/09/2026 · 06:42</T></View></View>
 <RunMap route height={155}/>
 <View style={S.row}><Avatar size={32}/><View style={S.fill}><T bold>Corrida Matinal</T></View>{menu('share-variant-outline',()=>notice('Corrida Matinal','5,21 km · '+time))}</View>
 <View style={[S.card,{gap:15}]}><Stats items={[[ '5,21 km','Distância'],[time,'Tempo'],['5’29”','Pace médio']]}/><Stats items={[[ '412','Calorias'],['32 m','Elevação'],['160','Freq. cardíaca']]}/></View>
 <View style={[S.card,S.row]}><Icon name="medal" size={37} color="#ffdb77"/><View style={S.fill}><T bold>Parabéns!</T><T color={C.muted} size={12}>Você superou seu último pace em 12 segundos.</T></View></View>
 <Btn label="Salvar" style={{borderRadius:12}} onPress={()=>{update({saved:true});go('home');}}/>
 </Body>;
}
