import {SHARE_PROJECT_ID,SHARE_API_KEY,SHARE_CONFIGURED,SHARE_RELEASE_APPROVED} from '../domain/shareConfig.ts';
import {newShareToken,validShareToken,SHARE_MAX_MINUTES,type ProfilePresentation} from '../domain/profileShare.ts';
type Document={name:string;fields:{payload?:{stringValue:string};expiresAt?:{timestampValue:string}}};
export type ShareInfo={token:string;expiresAt:string};
export type ShareAccess={count:number;first:string;last:string};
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
 if(!SHARE_RELEASE_APPROVED)throw Error('Compartilhamento real bloqueado até homologação.');
 if(!idToken||!Number.isSafeInteger(minutes)||minutes<1||minutes>SHARE_MAX_MINUTES)throw Error('Prazo ou sessão inválidos.');
 const token=newShareToken(),expiresAt=new Date(Date.now()+minutes*60000).toISOString(),payload=JSON.stringify(profile);
 if(new TextEncoder().encode(payload).length>800000||payload.length>300000)throw Error('Perfil muito grande para um único compartilhamento.');
 await request<Document>(url('',{documentId:token}),'POST',idToken,{fields:{payload:{stringValue:payload},expiresAt:{timestampValue:expiresAt}}});
 return {token,expiresAt};
}
export async function listShares(idToken:string):Promise<ShareInfo[]>{
 const result:ShareInfo[]=[];let pageToken='';do{const page:Page=await request<Page>(url('',{pageSize:'100',...(pageToken?{pageToken}:{})}),'GET',idToken);for(const d of page.documents||[]){const token=d.name.split('/').pop()||'',expiresAt=d.fields.expiresAt?.timestampValue||'';if(validShareToken(token)&&Number.isFinite(Date.parse(expiresAt)))result.push({token,expiresAt});}pageToken=page.nextPageToken||'';}while(pageToken);return result.sort((a,b)=>b.expiresAt.localeCompare(a.expiresAt));
}
function accessUrl(token:string){const u=url('/'+token);u.pathname=u.pathname.replace('/documents/profileShares/','/documents/profileShareAccess/');return u;}
export async function readShareAccess(token:string,idToken:string):Promise<ShareAccess>{
 if(!validShareToken(token)||!idToken)throw Error('Link ou sessão inválidos.');
 const response=await fetch(accessUrl(token),{headers:headers(idToken),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(response.status===404)return {count:0,first:'',last:''};
 if(!response.ok)throw Error('Histórico indisponível: confira as regras do Firebase.');
 const doc=await response.json(),fields=doc.fields||{};
 return {count:Number(fields.count?.integerValue||0),first:fields.first?.timestampValue||'',last:fields.last?.timestampValue||''};
}
export async function recordShareAccess(token:string,signal?:AbortSignal):Promise<void>{
 if(!validShareToken(token))return;
 const u=accessUrl(token),name='projects/'+SHARE_PROJECT_ID+'/databases/(default)/documents/profileShareAccess/'+token;
 u.pathname=u.pathname.replace(/\/documents\/profileShareAccess\/[^/]+$/,'/documents:commit');
 const time=(fieldPath:string)=>({fieldPath,setToServerValue:'REQUEST_TIME'});
 const send=async(write:unknown)=>fetch(u,{method:'POST',headers:headers(),body:JSON.stringify({writes:[write]}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal});
 // The create precondition preserves the first server timestamp. The update is atomic.
 const created=await send({update:{name,fields:{count:{integerValue:'1'}}},updateTransforms:[time('first'),time('last')],currentDocument:{exists:false}});
 if(created.ok)return;
 if(signal?.aborted)return;
 // Only fall back on an explicit conflict/precondition failure, not an ambiguous network failure.
 if(![400,403,409,412].includes(created.status))throw Error('Histórico indisponível.');
 const updated=await send({transform:{document:name,fieldTransforms:[{fieldPath:'count',increment:{integerValue:'1'}},time('last')]},currentDocument:{exists:true}});
 if(!updated.ok)throw Error('Histórico indisponível.');
}
export async function revokeShare(token:string,idToken:string){if(!validShareToken(token)||!idToken)throw Error('Link ou sessão inválidos.');const response=await fetch(url('/'+token),{method:'DELETE',headers:headers(idToken),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('Não foi possível revogar o link.');
 // Revocation always takes priority. Historical aggregate is best-effort cleanup.
 try{await fetch(accessUrl(token),{method:'DELETE',headers:headers(idToken),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});}catch{/* link already revoked */}
}
export async function readShare(token:string,signal?:AbortSignal):Promise<{profile:ProfilePresentation;expiresAt:string}>{
 if(!validShareToken(token))throw Error('Link inválido.');
 const d=await request<Document>(url('/'+token),'GET',undefined,undefined,signal),expiresAt=d.fields.expiresAt?.timestampValue||'';
 if(!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.now())throw Error('Link expirado.');
 const profile=JSON.parse(d.fields.payload?.stringValue||'null') as ProfilePresentation;
 if(!profile||typeof profile.name!=='string'||!Array.isArray(profile.sections)||!Array.isArray(profile.employment)||!Array.isArray(profile.groups)||!Array.isArray(profile.featured)||!Array.isArray(profile.taught)||!Array.isArray(profile.links)||!profile.totals)throw Error('Perfil indisponível.');
 return {profile,expiresAt};
}
export function shareLink(token:string){const u=new URL(window.location.href);u.search='';u.hash='share='+token;return u.href;}

/** Live test uses only a synthetic profile; validates HTTP permissions rather than client-side expiry. */
export async function testShareSecurity(idToken:string,progress:(message:string)=>void):Promise<void>{
 if(!idToken)throw Error('Autentique-se como proprietário.');
 const tokens=[newShareToken(),newShareToken(),newShareToken()];
 const [active,expiring,unauthorized]=tokens;
 const payload=JSON.stringify({name:'Perfil fictício — teste de segurança',headline:'Homologação',company:'',location:'',contact:'',links:[],sections:[{title:'Competências',lines:['Fibra óptica','Anel óptico','Redes']}],totals:{count:0,minutes:0},areas:0,employment:[],featured:[],groups:[],taught:[]});
 const body=(expiresAt:string)=>({fields:{payload:{stringValue:payload},expiresAt:{timestampValue:expiresAt}}});
 const call=(u:URL,method='GET',token?:string,data?:unknown)=>fetch(u,{method,headers:headers(token),body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 const must=async(r:Response,statuses:number[],label:string)=>{if(!statuses.includes(r.status))throw Error(label+': HTTP '+r.status);};
 const deny=[401,403],unavailable=[401,403,404];
 const created:string[]=[];
 try{
  const future=new Date(Date.now()+120000).toISOString();
  progress('Verificando gravação do proprietário e leitura pelo link…');
  await must(await call(url('',{documentId:active}),'POST',idToken,body(future)),[200,201],'Criação pelo proprietário');created.push(active);
  const visible=await call(url('/'+active));await must(visible,[200],'Leitura pública autorizada');const doc=await visible.json() as Document;if(doc.fields.payload?.stringValue!==payload)throw Error('Conteúdo fictício divergente.');
  progress('Verificando bloqueio de listagem e escrita anônimas…');
  await must(await call(url('')),deny,'Listagem anônima');
  const anonymousWrite=await call(url('',{documentId:unauthorized}),'POST',undefined,body(future));if(anonymousWrite.ok)created.push(unauthorized);await must(anonymousWrite,deny,'Criação anônima');
  await must(await call(url('/'+active),'PATCH',undefined,body(future)),deny,'Alteração anônima');
  await must(await call(url('/'+active),'DELETE'),deny,'Exclusão anônima');
  progress('Verificando revogação pelo proprietário…');
  await revokeShare(active,idToken);
  await must(await call(url('/'+active)),unavailable,'Leitura após revogação');
  progress('Verificando expiração pelo servidor com um link fictício curto…');
  const expiresAt=new Date(Date.now()+20000).toISOString();
  await must(await call(url('',{documentId:expiring}),'POST',idToken,body(expiresAt)),[200,201],'Criação com prazo curto');created.push(expiring);
  await must(await call(url('/'+expiring)),[200],'Leitura antes da expiração');
  await new Promise(resolve=>setTimeout(resolve,Math.max(0,Date.parse(expiresAt)-Date.now()+2500)));
  await must(await call(url('/'+expiring)),deny,'Leitura após expiração pelo servidor');
  await must(await call(url('/'+expiring),'GET',idToken),[200],'Confirmação de que o documento expirado ainda existe');
 }finally{
  for(const token of created){try{await call(url('/'+token),'DELETE',idToken);}catch{/* Owner can remove synthetic documents from managed links if network is unavailable. */}}
 }
}
