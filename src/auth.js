import './authCrypto';
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient} from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {Platform} from 'react-native';

const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const backend=url&&key?createClient(url,key,{
 auth:{storage:AsyncStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce'},
}):null;
const redirect=()=>Platform.OS==='web'?new URL('/?auth=callback',window.location.origin).href:Linking.createURL('auth-callback',{scheme:'clubehealth'});

export function requireBackend(){
 if(!backend)throw new Error('Configure a URL e a chave pública do Supabase no arquivo .env.');
 return backend;
}

export async function emailAuth({login,name,email,password}){
 const client=requireBackend();
 const result=login?await client.auth.signInWithPassword({email,password}):await client.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:redirect()}});
 if(result.error)throw result.error;
 return result.data.session;
}

let callbackCode;
let callbackResult;
export async function completeCallback(link){
 if(!link||!backend)return null;
 const parsed=new URL(link);
 if(!parsed.pathname.endsWith('/auth-callback')&&parsed.host!=='auth-callback'&&parsed.searchParams.get('auth')!=='callback')return null;
 const hash=new URLSearchParams(parsed.hash.slice(1));
 const error=parsed.searchParams.get('error_description')||hash.get('error_description');
 if(error)throw new Error(error);
 const code=parsed.searchParams.get('code');
 if(!code)return null;
 if(callbackCode!==code){
  callbackCode=code;
  callbackResult=backend.auth.exchangeCodeForSession(code).then(({data,error})=>{
   if(error)throw error;
   return data.session;
  });
 }
 return callbackResult;
}

export async function socialAuth(provider){
 const client=requireBackend();
 const callback=redirect();
 const scopes={
  google:process.env.EXPO_PUBLIC_GOOGLE_BIRTHDAY==='true'?'https://www.googleapis.com/auth/user.birthday.read':undefined,
  facebook:process.env.EXPO_PUBLIC_FACEBOOK_BIRTHDAY==='true'?'user_birthday':undefined,
 };
 const {data,error}=await client.auth.signInWithOAuth({
  provider,options:{redirectTo:callback,skipBrowserRedirect:Platform.OS!=='web',scopes:scopes[provider]},
 });
 if(error)throw error;
 if(Platform.OS==='web')return null;
 const result=await WebBrowser.openAuthSessionAsync(data.url,callback);
 if(result.type!=='success')return null;
 return completeCallback(result.url);
}

export function displayBirth(value){
 if(typeof value!=='string')return '';
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value.split('-').reverse().join('/');
 const match=value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 return match?match[2].padStart(2,'0')+'/'+match[1].padStart(2,'0')+'/'+match[3]:'';
}
export function isoBirth(value){
 if(!/^\d{2}\/\d{2}\/\d{4}$/.test(value||''))return null;
 const [day,month,year]=value.split('/');
 const iso=year+'-'+month+'-'+day;
 const date=new Date(iso+'T00:00:00Z');
 return Number(year)>=1900&&!Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===iso&&date.getTime()<=Date.now()?iso:null;
}
export async function loadProfile(session){
 const client=requireBackend();
 const {data,error}=await client.from('profiles').select('birth,gender,height,weight,cep,street,number,neighborhood,city,state,avatar_path').eq('id',session.user.id).maybeSingle();
 if(error)throw error;
 const metadata=session.user.user_metadata||{};
 const name=metadata.full_name||metadata.name||session.user.email?.split('@')[0]||'';
 if(data)return {completed:true,profile:{...data,birth:displayBirth(data.birth),name}};
 const provider=session.user.app_metadata?.provider;
 const raw=metadata.birthdate||metadata.birthday;
 const iso=/^\d{4}-\d{2}-\d{2}$/.test(raw||'');
 let birth=iso?displayBirth(raw):provider==='facebook'||provider==='google'?displayBirth(raw):'';
 if(!isoBirth(birth)&&session.provider_token&&['google','facebook'].includes(provider)){
  const result=await client.functions.invoke('social-birthday',{body:{provider,accessToken:session.provider_token},timeout:5500}).catch(()=>null);
  birth=displayBirth(result?.data?.birthday);
 }
 return {completed:false,profile:{name,birth:isoBirth(birth)?birth:''}};
}

export async function saveProfile(form){
 const one=(key)=>String(form[key]||'').trim();
 const client=requireBackend();
 const {data:{user},error:authError}=await client.auth.getUser();
 if(authError||!user)throw new Error('Sua sessão expirou. Entre novamente.');
 const {error}=await client.from('profiles').upsert({
  id:user.id,birth:isoBirth(form.birth),gender:form.gender||null,height:one('height')||null,weight:one('weight')||null,
  cep:one('cep').replace(/\D/g,''),street:one('street'),number:one('number'),neighborhood:one('neighborhood'),city:one('city'),state:one('state').toUpperCase(),
 },{onConflict:'id'});
 if(error)throw error;
}
export async function lookupCep(cep){
 const {data,error}=await requireBackend().functions.invoke('cep',{body:{cep},timeout:18000});
 if(error){
  const details=await error.context?.json?.().catch(()=>null);
  throw new Error(details?.error||'Consulta aos Correios indisponível.');
 }
 return data;
}
