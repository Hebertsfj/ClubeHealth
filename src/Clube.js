import React,{useRef,useState} from 'react';
import {Image,Modal,Pressable,View} from 'react-native';
import {Avatar,Bar,Body,Btn,C,Header,Icon,Item,PhotoCard,S,T,Tabs,photos} from './ui';

import ChallengeCard from './challenges/ChallengeCard';
import {challengeToday,enrollInChallenge} from './challenges/api';

const arrow=<Icon name="chevron-right" size={16} color={C.muted}/>;
const named=(names)=>names.map((name,i)=>[name,['42:11','43:02','44:15','45:01','45:26','45:30','46:02','46:18'][i]]);
const rankings={
 Geral:['Lucas R.','Mariana S.','Gabriel M.','Pedro A.','Você','Rafaela C.','Carlos T.','Julia M.'],
 Amigos:['Gabriel M.','Pedro A.','Você','Julia M.'],
 Cidade:['Lucas R.','Pedro A.','Rafaela C.','Você','Carlos T.'],
 Estado:['Mariana S.','Gabriel M.','Pedro A.','Rafaela C.','Você','Julia M.'],
};
export function Ranking({back,notice}){
 const [scope,setScope]=useState('Geral'),[distance,setDistance]=useState(0),[period,setPeriod]=useState(0);
 return <Body>
 <Header title="Ranking" back={back} action={<Pressable accessibilityLabel="Sobre o ranking" onPress={()=>notice('Ranking','Classificação de exemplo por distância e período.')}><Icon name="account-group-outline" color={C.green}/></Pressable>}/>
 <Tabs items={Object.keys(rankings)} value={scope} onChange={setScope}/>
 <View style={S.row}>{[[['10K','5K','21K'],distance,setDistance],[['Esta semana','Este mês'],period,setPeriod]].map(([items,index,set])=><Pressable key={items[0]} onPress={()=>set((index+1)%items.length)} style={[S.card,S.between,{flex:1,padding:7}]}><T size={12}>{items[index]}</T><Icon name="chevron-down" size={15}/></Pressable>)}</View>
 <View style={{gap:4}}>{named(rankings[scope]).map(([name,time],i)=><View key={name} style={[S.row,{padding:9,borderRadius:8,backgroundColor:name==='Você'?C.green:C.card}]}><T style={{width:18}} bold color={name==='Você'?'#112414':C.text}>{i+1}</T>{i===0?<View style={[S.center,{width:30,height:30,borderRadius:15,backgroundColor:'#f7d46d'}]}><T color="#3c2c05" bold>1</T></View>:<Avatar size={30} person={name==='Você'?0:i}/>}<T style={S.fill} bold={name==='Você'} color={name==='Você'?'#112414':C.text}>{name}</T><T size={12} color={name==='Você'?'#112414':C.muted}>{time}</T></View>)}</View>
 </Body>;
}

export function Challenges({accountId,challenges,challengeError,markEnrolled,notice,params}){
 const today=challengeToday();
 const [tab,setTab]=useState(params.tab||'Em andamento');
 const [selected,setSelected]=useState(null);
 const [busy,setBusy]=useState(false);
 const confirming=useRef(false);
 const visible=challenges.filter(challenge=>challenge.ends_on>=today&&
  (tab==='Próximos'?challenge.starts_on>today:challenge.starts_on<=today));

 function cancel(){
  if(!confirming.current)setSelected(null);
 }

 async function confirm(){
  if(!selected||confirming.current)return;
  confirming.current=true;
  setBusy(true);
  try{
   await enrollInChallenge(selected.id,accountId);
   markEnrolled(selected.id);
   setSelected(null);
  }catch{
   setSelected(null);
   notice('Inscrição indisponível','Não foi possível confirmar. Confira se o desafio continua aberto e tente novamente.');
  }finally{
   confirming.current=false;
   setBusy(false);
  }
 }

 return <Body>
  <Header title="Desafios"/>
  <Tabs items={['Em andamento','Próximos']} value={tab} onChange={setTab}/>
  {challengeError&&<T color={C.muted} center>Não foi possível atualizar os desafios.</T>}
  {!visible.length&&<T color={C.muted} center>{accountId?'Nenhum desafio nesta categoria.':'Entre na sua conta para ver os desafios.'}</T>}
  {visible.map(challenge=><ChallengeCard key={challenge.id} challenge={challenge} onEnroll={()=>setSelected(challenge)}/>)}
  <Modal transparent visible={Boolean(selected)} animationType="fade" onRequestClose={cancel}>
   <View style={[S.center,{flex:1,padding:20,backgroundColor:'#000a'}]}>
    <View accessibilityViewIsModal style={[S.card,{width:'100%',maxWidth:360,gap:12}]}>
     <T bold size={18}>Você confirma sua inscrição nesse desafio?</T>
     <T color={C.muted}>{selected?.name}</T>
     <View style={S.row}>
      <Btn label="Cancelar" kind="outline" style={{flex:1}} onPress={cancel}/>
      <Btn label={busy?'Confirmando…':'Confirmar'} style={{flex:1}} onPress={confirm}/>
     </View>
    </View>
   </View>
  </Modal>
 </Body>;
}

const medals=[['BRONZE','#be8156'],['SILVER','#b7c3d1'],['GOLD','#e6ad48'],['BLACK','#6d737a'],['ELITE','#a389ff']];
export function Levels({back,notice}){
 return <Body>
 <Header title="" back={back}/>
 <View style={{alignItems:'center',gap:7}}><T color="#b5e2b1">Seu nível atual</T><Icon name="shield-half-full" size={100} color="#c6ced8"/><T bold size={24}>SILVER</T></View>
 <Bar value={62}/><T bold center>1.240 / 2.000 pts</T><T color={C.muted} center size={12}>Faltam 760 pontos para <T color={C.green} size={12} bold>GOLD</T></T>
 <View style={[S.between,{marginVertical:10}]}>{medals.map(([name,tint])=><Pressable key={name} onPress={()=>notice(name,name==='SILVER'?'Seu nível atual.':'Nível do Clube Health.')} style={{alignItems:'center',gap:2}}><Icon name="shield-star" color={tint} size={36}/><T size={9}>{name}</T></Pressable>)}</View>
 <T bold>Conquistas recentes</T><Item icon="run" title="5K Concluído" sub="+200 pontos" box/><Item icon="calendar-check" title="3 semanas seguidas" sub="+150 pontos" box/><Item icon="timer-outline" title="Novo recorde de pace" sub="+100 pontos" box/>
 </Body>;
}

const rewards=[
 ['ticket-percent-outline','R$ 50 de desconto','em tênis Nike','2.000 pts','Descontos','#90d1fd'],
 ['cup-water','Shake Health','','1.900 pts','Produtos','#ffdb77'],
 ['ticket-confirmation-outline','Inscrição gratuita','em prova 5K','2.000 pts','Experiências','#e3caab'],
 ['tshirt-crew-outline','Camisa Clube Health','','1.800 pts','Produtos','#fa7972'],
];
export function Benefits({back,notice}){
 const [tab,setTab]=useState('Todos');
 return <Body>
 <Header title="Benefícios" back={back}/><Tabs items={['Todos','Produtos','Descontos','Experiências']} value={tab} onChange={setTab}/>
 <View style={[S.row,{marginVertical:6}]}><Icon name="medal" size={46} color="#ffdb77"/><View><T size={12}>Seus pontos</T><T size={26} bold>1.840</T></View></View>
 {rewards.filter((r)=>tab==='Todos'||r[4]===tab).map(([icon,name,sub,points,,color])=><Item key={name} icon={icon} title={name} sub={[sub,points].filter(Boolean).join('\n')} box tint={color} end={arrow} onPress={()=>notice(name,'Resgate demonstrativo · '+points)}/>)}
 </Body>;
}

const products=[
 ['Camiseta Performance','R$ 129,90','shirt','Vestuário'],
 ['Boné','R$ 79,90','cap','Acessórios'],
 ['Garrafa Térmica','R$ 99,90','bottle','Acessórios'],
 ['Meia Performance','R$ 59,90','sock','Vestuário'],
];
export function Shop({back,notice}){
 const [tab,setTab]=useState('Vestuário'),[filtered,setFiltered]=useState(false);
 const visible=filtered&&tab!=='Todos'?products.filter((p)=>p[3]===tab):products;
 return <Body>
 <Header title="Loja" back={back} action={<Pressable accessibilityLabel="Sacola" onPress={()=>notice('Sacola','A loja está em modo de demonstração.')}><Icon name="shopping-outline"/></Pressable>}/>
 <Tabs items={['Vestuário','Acessórios','Suplementos','Todos']} value={tab} onChange={(value)=>{setTab(value);setFiltered(true);}}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{visible.map(([name,price,photo])=><Pressable key={name} style={{width:'48.5%',backgroundColor:'#f8f8f8',borderRadius:10,overflow:'hidden'}} onPress={()=>notice(name,price+' · Catálogo demonstrativo')}><Image source={photos[photo]} resizeMode="cover" style={{width:'100%',height:140,backgroundColor:'#fff'}}/><View style={{padding:8,gap:2}}><T color="#222" size={11}>{name}</T><T color="#111" bold>{price}</T></View></Pressable>)}</View>
 {!visible.length&&<T color={C.muted} center>Em breve, novos produtos.</T>}
 </Body>;
}

function Post({name,place,time,person,caption,photo,notice}){
 const [liked,setLiked]=useState(false);
 return <View style={{borderRadius:12,padding:9,gap:8,backgroundColor:'#f5f5f3'}}>
 <View style={S.row}><Avatar person={person}/><View style={S.fill}><T bold size={13} color="#121412">{name}</T><T size={9} color="#5c6661">Hoje às {time} · {place}</T></View></View>
 <T size={13} color="#151916">{caption}</T>
 {photo&&<Image source={photo} style={{width:'100%',height:154,borderRadius:7}}/>}
 <View style={S.row}><Pressable accessibilityLabel="Curtir publicação" style={[S.row,{gap:3}]} onPress={()=>setLiked(!liked)}><Icon name={liked?'heart':'heart-outline'} size={19} color={liked?'#dc3d50':'#202421'}/><T size={11} color="#202421">{liked?249:248}</T></Pressable><Pressable accessibilityLabel="Comentários" style={[S.row,{gap:3}]} onPress={()=>notice('Comentários','12 comentários de exemplo.')}><Icon name="comment-outline" size={17} color="#202421"/><T size={11} color="#202421">12</T></Pressable><Pressable accessibilityLabel="Compartilhar publicação" style={[S.row,{gap:3}]} onPress={()=>notice('Compartilhar','Publicação de demonstração.')}><Icon name="share-variant-outline" size={17} color="#202421"/><T size={11} color="#202421">4</T></Pressable></View>
 </View>;
}
export function Community({go,notice}){
 const [tab,setTab]=useState('Feed');
 return <Body><Header title="Comunidade"/><Tabs items={['Feed','Clubes','Eventos']} value={tab} onChange={setTab}/>
 {tab==='Feed'&&<><Post name="Julia Torres" time="07:12" place="Vitória - ES" person={1} caption="Mais um treino concluído! Disciplina hoje, resultados sempre! 💛" photo={photos.sunset} notice={notice}/><Post name="Rafael Mendes" time="07:42" place="Vila Velha - ES" person={2} caption="5K na conta! #ClubeHealth" notice={notice}/></>}
 {tab==='Clubes'&&<Item icon="account-group-outline" title="Clube Health Run" sub="Corredores de Vitória e Vila Velha" box onPress={()=>go('events')}/>}
 {tab==='Eventos'&&<Item icon="calendar-outline" title="Eventos do Clube" sub="Encontre sua próxima corrida." box end={arrow} onPress={()=>go('events')}/>}
 </Body>;
}
const events=[['CLUBE\nHEALTH RUN','5K · 10K · 21K\nVITÓRIA - ES','15 NOV 2026','Inscreva-se',photos.event],['TREINO EM GRUPO','Praia de Camburi','28 SET 2026','Participar',photos.sunset]];
export function Events({back,user,update}){
 const [tab,setTab]=useState('Próximos');
 const joined=user.events||[];
 return <Body><Header title="Eventos" back={back}/><Tabs items={['Próximos','Meus eventos']} value={tab} onChange={setTab}/>
 {events.filter(([title])=>tab==='Próximos'||joined.includes(title)).map(([title,sub,date,cta,photo])=><View key={title} style={S.hero}><PhotoCard source={photo} height={166} style={{borderWidth:0,borderRadius:0}}><T bold size={21} style={{lineHeight:23}}>{title}</T><T size={12}>{sub}</T></PhotoCard><View style={[S.between,{backgroundColor:C.card,padding:8}]}><T size={11} bold>{date}</T><Btn label={joined.includes(title)?'Confirmado ✓':cta} style={{minHeight:34,borderRadius:8,paddingHorizontal:13}} onPress={()=>update({events:joined.includes(title)?joined.filter(x=>x!==title):[...joined,title]})}/></View></View>)}
 {tab==='Meus eventos'&&!joined.length&&<T center color={C.muted}>Você ainda não confirmou nenhum evento.</T>}
 </Body>;
}
