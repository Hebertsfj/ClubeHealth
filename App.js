import React,{useCallback,useEffect,useRef,useState} from 'react';
import {AppState,BackHandler,Modal,Platform,Pressable,StatusBar,StyleSheet,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import {backend,completeCallback,loadProfile} from './src/auth';
import {Welcome,Account,Initial,Goals,Devices,Ready} from './src/Onboarding';
import {loadRunningProgress} from './src/activity/storage';
import {Home,Start,Running,Summary} from './src/Activity';
import {Ranking,Challenges,Levels,Benefits,Shop,Community,Events} from './src/Clube';
import {Profile} from './src/Profile';
import AdminChallenges from './src/challenges/AdminChallenges';
import {canManageChallenges,challengeToday,loadChallenges} from './src/challenges/api';
import {deleteProfilePhoto} from './src/profile/photo';
import {signedAvatar,uploadAvatar} from './src/profile/avatarStorage';
import {Btn,C,Icon,Item,S,T} from './src/ui';

const screens={welcome:Welcome,account:Account,initial:Initial,goals:Goals,devices:Devices,ready:Ready,home:Home,start:Start,running:Running,summary:Summary,ranking:Ranking,challenges:Challenges,levels:Levels,benefits:Benefits,shop:Shop,community:Community,events:Events,profile:Profile,admin:AdminChallenges};
const tabs=[['home','home-outline','Início'],['start','calendar-check-outline','Atividades'],['challenges','trophy-outline','Desafios'],['community','account-group-outline','Comunidade'],['more','menu','Mais']];
const tabScreens=new Set(['home','ranking','challenges','community','profile']);
const menu=[['profile','account-circle-outline','Perfil'],['ranking','chart-bar','Ranking'],['levels','shield-star-outline','Níveis e conquistas'],['benefits','gift-outline','Benefícios'],['shop','shopping-outline','Loja Clube Health'],['events','calendar-outline','Eventos']];
const storageKey='clube-health-demo';
const webScreen=Platform.OS==='web'?new URLSearchParams(globalThis.location?.search||'').get('tela'):null;
const initialRoute=Object.hasOwn(screens,webScreen)?webScreen:'welcome';

function AppContent(){
 const [stack,setStack]=useState([{name:initialRoute,params:{}}]);
 const [user,setUser]=useState({});
 const [loaded,setLoaded]=useState(!backend);
 const [accountId,setAccountId]=useState(null);
 const activeAccount=useRef(null);
 const [dialog,setDialog]=useState(null);
 const [adminAccount,setAdminAccount]=useState(null);
 const [challengeFeed,setChallengeFeed]=useState(null);
 const [more,setMore]=useState(false);
 const {name,params}=stack[stack.length-1];
 const Screen=screens[name];
 const isAdmin=Boolean(accountId&&adminAccount===accountId);
 const challengeData=challengeFeed?.accountId===accountId?challengeFeed:null;
 const challenges=challengeData?.items||[];
 useEffect(()=>{
  if(!accountId){setAdminAccount(null);setChallengeFeed(null);return;}
  let current=true;
  canManageChallenges().then(allowed=>{
   if(current)setAdminAccount(allowed?accountId:null);
  }).catch(()=>{if(current)setAdminAccount(null);});
  return ()=>{current=false;};
 },[accountId]);
 useEffect(()=>{
  if(!accountId||!['home','challenges'].includes(name))return;
  let current=true;
  let loading=false;
  async function refresh(){
   if(loading)return;
   loading=true;
   try{
    const items=await loadChallenges();
    if(current)setChallengeFeed(prev=>{
     const confirmed=new Set(prev?.accountId===accountId?prev.items.filter(item=>item.enrolled).map(item=>item.id):[]);
     return {accountId,items:items.map(item=>confirmed.has(item.id)?{...item,enrolled:true}:item),error:false};
    });
   }catch{
    const today=challengeToday();
    if(current)setChallengeFeed(prev=>({
     accountId,items:prev?.accountId===accountId?prev.items.filter(item=>item.starts_on<=today&&today<=item.ends_on):[],error:true,
    }));
   }finally{
    loading=false;
   }
  }
  refresh();
  const timer=setInterval(refresh,30000);
  const listener=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
  return ()=>{current=false;clearInterval(timer);listener.remove();};
 },[accountId,name,params]);
 function markEnrolled(id){
  setChallengeFeed(prev=>prev?.accountId===accountId?{
   ...prev,items:prev.items.map(item=>item.id===id?{...item,enrolled:true}:item),
  }:prev);
 }

 useEffect(()=>{
  if(!backend){
   let live=true;
   AsyncStorage.getItem(storageKey+':avatar:preview').then((uri)=>{
    if(live&&uri)setUser(prev=>prev.avatarUri?prev:{...prev,avatarUri:uri});
   }).catch(()=>{});
   AsyncStorage.getItem(storageKey+':weekly:preview').then((value)=>{
    if(live&&value)setUser(prev=>prev.runTotals?prev:{...prev,runTotals:JSON.parse(value)});
   }).catch(()=>{});
   return ()=>{live=false;};
  }
  let live=true,activeId=null,generation=0;
  const showError=(error)=>{if(live)setDialog({title:'Não foi possível carregar o perfil',message:error.message});};
  const processSession=async(session)=>{
   if(!live)return;
   const id=session?.user.id||null;
   if(!id){
    if(activeId){
     generation++;
     activeId=null;
     activeAccount.current=null;
     setAccountId(null);
     setUser({});
     setMore(false);
     setStack([{name:'welcome',params:{}}]);
    }
    setLoaded(true);
    return;
   }
   if(activeId===id)return;
   activeId=id;
   activeAccount.current=id;
   const request=++generation;
   setLoaded(false);
   try{
    const avatarKey=storageKey+':avatar:'+id;
    const [{profile,completed},stored,localAvatar,runningProgress]=await Promise.all([
     loadProfile(session),AsyncStorage.getItem(storageKey+':'+id).catch(()=>null),
     AsyncStorage.getItem(avatarKey).catch(()=>null),
     loadRunningProgress(id).catch(()=>null),
    ]);
    if(!live||request!==generation)return;
    const progress=stored?JSON.parse(stored):{};
    setUser({...progress,...profile,avatarUri:localAvatar,runningProgress});
    setAccountId(id);
    setDialog(null);
    setStack([{name:completed?'home':'initial',params:{}}]);
    if(completed&&localAvatar&&!profile.avatar_path){
     uploadAvatar(id,localAvatar,true).then(path=>{
      if(live&&request===generation)setUser(prev=>prev.avatar_path?prev:{...prev,avatar_path:path});
     }).catch(()=>{});
    }
   }catch(error){
    if(!live||request!==generation)return;
    activeId=null;
    activeAccount.current=null;
    setAccountId(null);
    setUser({});
    setStack([{name:'account',params:{login:true}}]);
    showError(error);
   }finally{
    if(live&&request===generation)setLoaded(true);
   }
  };
  const {data:{subscription}}=backend.auth.onAuthStateChange((event,session)=>{
   if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))setTimeout(()=>processSession(session),0);
  });
  const open=async(url)=>{
   try{
    const session=await completeCallback(url);
    if(session&&Platform.OS==='web')window.history.replaceState({},'', '/');
   }catch(error){
    if(live){setLoaded(true);setStack([{name:'account',params:{login:true}}]);showError(error);}
   }
  };
  const link=Linking.addEventListener('url',({url})=>open(url));
  if(Platform.OS==='web')open(window.location.href);
  else Linking.getInitialURL().then(open).catch(showError);
  const state=Platform.OS!=='web'?AppState.addEventListener('change',(next)=>{
   if(next==='active')backend.auth.startAutoRefresh();
   else backend.auth.stopAutoRefresh();
  }):null;
  return ()=>{live=false;subscription.unsubscribe();link.remove();state?.remove();if(state)backend.auth.stopAutoRefresh();};
 },[]);
 useEffect(()=>{
  if(accountId&&loaded){
   const {events,saved,goals,runTotals}=user;
   AsyncStorage.setItem(storageKey+':'+accountId,JSON.stringify({events,saved,goals,runTotals})).catch(()=>{});
  }
 },[accountId,loaded,user]);
 useEffect(()=>{
  if(!backend&&user.runTotals)AsyncStorage.setItem(storageKey+':weekly:preview',JSON.stringify(user.runTotals)).catch(()=>{});
 },[user.runTotals]);
 useEffect(()=>{
  if(!accountId||!user.avatar_path)return;
  const path=user.avatar_path;
  let current=true;
  async function refresh(){
   try{
    const uri=await signedAvatar(path);
    if(!current||activeAccount.current!==accountId)return;
    setUser(prev=>prev.avatar_path===path?{...prev,avatarUri:uri}:prev);
   }catch{
    // Mantém a foto visível e tenta renovar o link quando o app voltar ao primeiro plano.
   }
  }
  refresh();
  const timer=setInterval(refresh,50*60*1000);
  const foreground=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
  return ()=>{current=false;clearInterval(timer);foreground.remove();};
 },[accountId,user.avatar_path]);
 const go=useCallback((next,options={})=>{
  setMore(false);
  setStack((prev)=>{
   const route={name:next,params:options};
   if(next==='home'||next==='welcome')return [route];
   const last=prev[prev.length-1];
   if(last.name===next)return [...prev.slice(0,-1),route];
   return [...prev,route];
  });
 },[]);
 const back=useCallback(()=>{setStack((prev)=>prev.length>1?prev.slice(0,-1):[{name:'home',params:{}}]);},[]);
 useEffect(()=>{
  const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(stack.length>1){back();return true;}return false;});
  return ()=>sub.remove();
 },[back,stack.length]);
 async function signOut(){
  if(!backend)return;
  const {error}=await backend.auth.signOut({scope:'local'});
  if(error)setDialog({title:'Não foi possível sair',message:error.message});
 }
 function update(values){setUser(prev=>({...prev,...(typeof values==='function'?values(prev):values)}));}
 async function changeAvatar(uri){
  if(accountId){
   let path;
   try{
    path=await uploadAvatar(accountId,uri);
   }catch(error){
    await deleteProfilePhoto(uri);
    throw new Error(error.message||'Não foi possível salvar a foto na sua conta.');
   }
   const remoteUri=await signedAvatar(path).catch(()=>null);
   if(activeAccount.current===accountId){
    update({avatar_path:path,avatarUri:remoteUri||uri});
    if(remoteUri)await deleteProfilePhoto(uri);
   }else{
    await deleteProfilePhoto(uri);
   }
   return;
  }
  const key=storageKey+':avatar:preview';
  try{
   await AsyncStorage.setItem(key,uri);
   update({avatarUri:uri});
   await deleteProfilePhoto(user.avatarUri);
  }catch{
   await deleteProfilePhoto(uri);
   throw new Error('Não foi possível salvar a foto neste dispositivo.');
  }
 }
 const appProps={go,back:name==='initial'&&accountId?signOut:back,user,update,changeAvatar,params,isAdmin,accountId,challenges,challengeError:challengeData?.error,markEnrolled,notice:(title,message)=>setDialog({title,message})};
 return <View style={styles.outer}><SafeAreaView style={[styles.frame,Platform.OS==='web'&&name!=='welcome'&&{paddingTop:20}]} edges={name==='welcome'?['bottom']:['top','bottom']}>
 <StatusBar barStyle="light-content" translucent backgroundColor="transparent"/>
 {loaded&&<Screen key={name+String(params.login||'')} {...appProps}/>}
 {tabScreens.has(name)&&<View style={styles.tabs}>{tabs.map(([route,icon,label])=>{
  const active=route===name||(route==='more'&&['ranking','profile'].includes(name));
  return <Pressable key={route} accessibilityRole="tab" accessibilityState={{selected:active}} onPress={()=>route==='more'?setMore(true):go(route)} style={styles.tab}><Icon name={icon} size={21} color={active?C.green:C.text}/><T size={9} color={active?C.green:C.muted}>{label}</T></Pressable>;
 })}</View>}
 <Modal visible={more||Boolean(dialog)} transparent animationType="fade" onRequestClose={()=>{setMore(false);setDialog(null);}}>
 <View style={styles.overlay}><Pressable accessibilityLabel="Fechar" style={StyleSheet.absoluteFill} onPress={()=>{setMore(false);setDialog(null);}}/><View style={styles.panel}>
 {dialog?<><T size={21} bold>{dialog.title}</T><T color={C.muted}>{dialog.message}</T><Btn label="Fechar" onPress={()=>setDialog(null)}/></>:<><T size={21} bold>Mais</T>{menu.map(([route,icon,title])=><Item key={route} icon={icon} title={title} onPress={()=>go(route)} end={<Icon name="chevron-right" size={16}/>}/>)}{isAdmin&&<Item icon="shield-account-outline" title="Administração" onPress={()=>go('admin')}/>}
 {accountId&&<Item icon="logout" title="Sair da conta" onPress={signOut}/>}</>}
 </View></View>
 </Modal>
 </SafeAreaView></View>;
}
const styles=StyleSheet.create({
 outer:{flex:1,backgroundColor:'#060a09',alignItems:'center'},
 frame:{flex:1,width:'100%',maxWidth:Platform.OS==='web'?440:undefined,backgroundColor:C.bg},
 tabs:{flexDirection:'row',borderTopWidth:1,borderColor:C.line,backgroundColor:C.bg,minHeight:54},
 tab:{flex:1,alignItems:'center',justifyContent:'center',gap:4},
 overlay:{flex:1,backgroundColor:'#000a',alignItems:'center',justifyContent:'flex-end',padding:16,paddingBottom:26},
 panel:{...S.card,width:'100%',maxWidth:410,gap:10,padding:16},
});
export default function App(){return <SafeAreaProvider><AppContent/></SafeAreaProvider>;}
