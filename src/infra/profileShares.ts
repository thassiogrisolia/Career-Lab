import {SHARE_PROJECT_ID,SHARE_API_KEY,SHARE_CONFIGURED} from '../domain/shareConfig.ts';
import {newShareToken,validShareToken,SHARE_MAX_MINUTES,type ProfilePresentation} from '../domain/profileShare.ts';
type Document={name:string;fields:{payload?:{stringValue:string};expiresAt?:{timestampValue:string}}};
export type ShareInfo={token:string;expiresAt:string};
type Page={documents?:Document[];nextPageToken?:string};
function requireConfig(){if(!SHARE_CONFIGURED)throw Error('Compartilhamento ainda não configurado.');}
function url(path:string,params:Record<string,string>={}){requireConfig();const u=new URL('https://firestore.googleapis.com/v1/projects/'+SHARE_PROJECT_ID+'/databases/(default)/documents/profileShares'+path);u.searchParams.set('key',SHARE_API_KEY);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u;}
function headers(idToken?:string):Headers{const h=new Headers({'Content-Type':'application/json'});if(idToken)h.set('Authorization','Bearer '+idToken);return h;}
async function request<T>(u:URL,method='GET',idToken?:string,body?:unknown,signal?:AbortSignal):Promise<T>{
 const response=await fetch(u,{method,headers:headers(idToken),body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal});
 if(!response.ok)throw Error(response.status===401?'Sessão inválida. Autentique-se novamente.':response.status===403||response.status===404?'Acesso indisponível ou link expirado/revogado.':'Não foi possível consultar o compartilhamento.');
 return await response.json() as T;
}
export async function ownerSignIn(email:string,password:string):Promise<string>{
 requireConfig();const u=new URL('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword');u.searchParams.set('key',SHARE_API_KEY);
 const result=await request<{idToken:string}>(u,'POST',undefined,{email,password,returnSecureToken:true});if(!result.idToken)throw Error('Autenticação indisponível.');return result.idToken;
}
export async function createShare(profile:ProfilePresentation,minutes:number,idToken:string):Promise<ShareInfo>{
 if(!idToken||!Number.isSafeInteger(minutes)||minutes<1||minutes>SHARE_MAX_MINUTES)throw Error('Prazo ou sessão inválidos.');
 const token=newShareToken(),expiresAt=new Date(Date.now()+minutes*60000).toISOString(),payload=JSON.stringify(profile);
 if(new TextEncoder().encode(payload).length>800000||payload.length>300000)throw Error('Perfil muito grande para um único compartilhamento.');
 await request<Document>(url('',{documentId:token}),'POST',idToken,{fields:{payload:{stringValue:payload},expiresAt:{timestampValue:expiresAt}}});
 return {token,expiresAt};
}
export async function listShares(idToken:string):Promise<ShareInfo[]>{
 const result:ShareInfo[]=[];let pageToken='';do{const page:Page=await request<Page>(url('',{pageSize:'100',...(pageToken?{pageToken}:{})}),'GET',idToken);for(const d of page.documents||[]){const token=d.name.split('/').pop()||'',expiresAt=d.fields.expiresAt?.timestampValue||'';if(validShareToken(token)&&Number.isFinite(Date.parse(expiresAt)))result.push({token,expiresAt});}pageToken=page.nextPageToken||'';}while(pageToken);return result.sort((a,b)=>b.expiresAt.localeCompare(a.expiresAt));
}
export async function revokeShare(token:string,idToken:string){if(!validShareToken(token)||!idToken)throw Error('Link ou sessão inválidos.');const response=await fetch(url('/'+token),{method:'DELETE',headers:headers(idToken),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Não foi possível revogar o link.');}
export async function readShare(token:string,signal?:AbortSignal):Promise<{profile:ProfilePresentation;expiresAt:string}>{
 if(!validShareToken(token))throw Error('Link inválido.');
 const d=await request<Document>(url('/'+token),'GET',undefined,undefined,signal),expiresAt=d.fields.expiresAt?.timestampValue||'';
 if(!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.now())throw Error('Link expirado.');
 const profile=JSON.parse(d.fields.payload?.stringValue||'null') as ProfilePresentation;
 if(!profile||typeof profile.name!=='string'||!Array.isArray(profile.sections)||!Array.isArray(profile.employment)||!Array.isArray(profile.groups)||!Array.isArray(profile.featured)||!Array.isArray(profile.taught)||!Array.isArray(profile.links)||!profile.totals)throw Error('Perfil indisponível.');
 return {profile,expiresAt};
}
export function shareLink(token:string){const u=new URL(window.location.href);u.search='';u.hash='share='+token;return u.href;}
