import {backend} from '../auth';

const bucket='challenge-images';

export async function canManageChallenges(){
 const {data,error}=await backend.rpc('is_challenge_admin');
 if(error)throw error;
 return data===true;
}

async function readAll(query){
 const pageSize=200;
 const rows=[];
 for(let offset=0;;offset+=pageSize){
  const {data,error}=await query().range(offset,offset+pageSize-1);
  if(error)throw error;
  rows.push(...data);
  if(data.length<pageSize)return rows;
 }
}

export async function loadChallenges(){
 const [challenges,enrollments]=await Promise.all([
  readAll(()=>backend.from('active_challenges').select('id,name,starts_on,ends_on,description,image_path').order('starts_on').order('created_at',{ascending:false}).order('id')),
  readAll(()=>backend.from('challenge_enrollments').select('challenge_id').order('challenge_id')),
 ]);
 const enrolled=new Set(enrollments.map(row=>row.challenge_id));
 return challenges.map(row=>({
  ...row,
  image:backend.storage.from(bucket).getPublicUrl(row.image_path).data.publicUrl,
  enrolled:enrolled.has(row.id),
 }));
}

export function challengeToday(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts();
 const part=type=>parts.find(value=>value.type===type).value;
 return [part('year'),part('month'),part('day')].join('-');
}

export function parseDate(value){
 if(!/^\d{2}\/\d{2}\/\d{4}$/.test(value))return null;
 const iso=value.split('/').reverse().join('-');
 const parsed=new Date(iso+'T00:00:00Z');
 return Number.isFinite(parsed.getTime())&&parsed.toISOString().startsWith(iso)?iso:null;
}

export const displayDate=date=>date.split('-').reverse().join('/');

export async function publishChallenge({name,startsOn,endsOn,description,image}){
 const {data:{user},error:authError}=await backend.auth.getUser();
 if(authError||!user||!await canManageChallenges())throw new Error('Somente administradores podem publicar desafios.');
 const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[image.mimeType];
 if(!extension)throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
 const bytes=Uint8Array.from(atob(image.base64),char=>char.charCodeAt(0));
 if(bytes.length>5*1024*1024)throw new Error('A imagem deve ter no máximo 5 MB.');
 const path=user.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+extension;
 const storage=backend.storage.from(bucket);
 const {error:uploadError}=await storage.upload(path,bytes.buffer,{contentType:image.mimeType,upsert:false});
 if(uploadError)throw uploadError;
 const {error,status}=await backend.from('challenges').insert({
  name,starts_on:startsOn,ends_on:endsOn,description,image_path:path,
 });
 if(error){
  if(status>=400&&status<500)await storage.remove([path]).catch(()=>{});
  throw error;
 }
}

export async function enrollInChallenge(id,userId){
 const {error}=await backend.from('challenge_enrollments').upsert({challenge_id:id,user_id:userId},{
  onConflict:'challenge_id,user_id',ignoreDuplicates:true,
 });
 if(error)throw error;
}
