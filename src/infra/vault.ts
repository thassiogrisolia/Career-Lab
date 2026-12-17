import type {State,Envelope} from '../domain/types.ts';
import {emptyState} from '../domain/radar.ts';
import {GitHubStore} from './github.ts';
import {enc,dec,random,keyFor,seal,open,sealManifest,openManifest,unb64,hash} from './crypto.ts';
import {ACCESS_KEY,LegacyPasswordRequired,createAccessKey,verifyAccess} from './accessKey.ts';
const MANIFEST='vault/manifest.json';
const SYNC_STATUS='vault/queue-status.json';
function validatePath(path:string,id:string){
 const m=path.match(/^vault\/(?:documents\/\d{4}|school-documents)\/([a-f0-9]{64})\.bin$/);
 if(!m||m[1]!==id)throw Error('Caminho de documento inválido');
}
export class Vault {
 private constructor(private store:GitHubStore,private key:CryptoKey,private salt:Uint8Array,private sha:string|undefined,public tokenOnly=false){}
 static async unlock(token:string,password=''){
  const store=new GitHubStore(token.trim());await store.verify();
  const raw=await store.read(MANIFEST);
  const envelope=raw?JSON.parse(dec.decode(raw.bytes)) as Envelope:null;
  const salt=envelope?unb64(envelope.salt):random(16);
  const access=await store.read(ACCESS_KEY);
  if(access){
   if(!envelope)throw Error('Manifesto ausente; nenhum dado será recriado automaticamente.');
   const {key,state}=await verifyAccess(JSON.parse(dec.decode(access.bytes)),envelope);
   return {vault:new Vault(store,key,salt,raw?.sha,true),state:state as State};
  }
  if(!password)throw new LegacyPasswordRequired();
  if(password.length<12)throw Error('Informe a senha original do cofre (mínimo 12 caracteres).');
  const key=await keyFor(password,salt,true);
  const vault=new Vault(store,key,salt,raw?.sha);
  let state:State;
  try{state=envelope?await openManifest(envelope,key,MANIFEST) as State:emptyState()}catch{throw Error('A senha não desbloqueou o cofre. Nenhum dado foi alterado.')}
  if(state.schema!==1)throw Error('Schema desconhecido');
  return {vault,state};
 }
 async enableTokenOnly(state:State){
  if(this.tokenOnly)return;
  await this.ensureInitialized(state);
  await this.store.verify();
  const raw=await this.store.read(MANIFEST);
  if(!raw)throw Error('Manifesto ausente.');
  const envelope=JSON.parse(dec.decode(raw.bytes)) as Envelope;
  // Validate the existing key against the latest manifest before exposing it to private-repository access.
  await openManifest(envelope,this.key,MANIFEST);
  const existing=await this.store.read(ACCESS_KEY);
  if(!existing){
   const record=await createAccessKey(this.key,this.salt);
   await this.store.put(ACCESS_KEY,enc.encode(JSON.stringify(record)));
  }
  const check=await this.store.read(ACCESS_KEY);
  if(!check)throw Error('Não foi possível verificar a migração.');
  const validated=await verifyAccess(JSON.parse(dec.decode(check.bytes)),envelope);
  this.key=validated.key;this.tokenOnly=true;
 }
 async pull(){
  const raw=await this.store.read(MANIFEST);if(!raw){if(this.sha)throw Error('Manifesto remoto não encontrado.');return emptyState();}
  const s=await openManifest(JSON.parse(dec.decode(raw.bytes)),this.key,MANIFEST) as State;
  if(s.schema!==1)throw Error('Schema desconhecido');
  this.sha=raw.sha;return s;
 }
 async save(s:State){
  const envelope=await sealManifest(s,this.key,this.salt,MANIFEST);
  this.sha=await this.store.put(MANIFEST,enc.encode(JSON.stringify(envelope)),this.sha);
 }
 async ensureInitialized(s:State){if(!this.sha)await this.save({...s,updatedAt:new Date().toISOString()});}
 async putDocument(path:string,bytes:Uint8Array,id:string){
  validatePath(path,id);
  if(!this.sha)throw Error('Salve o cofre inicial antes de enviar documentos.');
  if(await hash(bytes)!==id)throw Error('Hash divergente');
  const prev=await this.store.read(path);
  if(prev){
   const plain=await open(prev.bytes,this.key,path);
   if(await hash(plain)!==id)throw Error('Documento existente divergente');
   return;
  }
  await this.store.put(path,await seal(bytes,this.key,path));
 }
 async document(path:string,id:string){
  validatePath(path,id);
  const raw=await this.store.read(path);
  if(!raw)throw Error('Arquivo ainda não sincronizado');
  const bytes=await open(raw.bytes,this.key,path);
  if(await hash(bytes)!==id)throw Error('Integridade do documento divergente');
  return bytes;
 }
 get initialized(){return !!this.sha}
 async listDocumentPaths(){return this.store.listDocumentPaths()}
 async auditFork(){const raw=await this.store.read(MANIFEST);if(!raw)throw Error('Manifesto não encontrado.');const s=await openManifest(JSON.parse(dec.decode(raw.bytes)),this.key,MANIFEST) as State;if(s.schema!==1)throw Error('Schema desconhecido');return {state:s,vault:new Vault(this.store,this.key,this.salt,raw.sha,this.tokenOnly)};}
 async auditSnapshot(){const raw=await this.store.read(MANIFEST);if(!raw)throw Error('Manifesto não encontrado.');const s=await openManifest(JSON.parse(dec.decode(raw.bytes)),this.key,MANIFEST) as State;if(s.schema!==1)throw Error('Schema desconhecido');return s;}
 async requestAudit(){
  const path='vault/queue-request.json';const prev=await this.store.read(path),ack=await this.store.read(SYNC_STATUS);
  if(prev){const request=JSON.parse(dec.decode(prev.bytes));const status=ack?JSON.parse(dec.decode(ack.bytes)):null;if(status?.requestSha!==prev.sha){if(request.protocol===2&&request.mode==='detect')return prev.sha;return null;}}
  return this.store.put(path,enc.encode(JSON.stringify({protocol:2,mode:'detect',audit:true,ids:[],manifestSha:this.sha,requestedAt:new Date().toISOString()})),prev?.sha);
 }
 async requestSync(mode:'detect'|'approve'|'academic'='detect',ids:string[]=[]){
  const path='vault/queue-request.json';
  const prev=await this.store.read(path);
  return this.store.put(path,enc.encode(JSON.stringify({protocol:2,mode,ids,manifestSha:this.sha,requestedAt:new Date().toISOString()})),prev?.sha);
 }
 async waitForSync(requestSha:string,progress:(message:string)=>void,active:()=>boolean=()=>true){
  for(let i=0;i<18&&active();i++){
   const raw=await this.store.read(SYNC_STATUS);
   if(raw){
    const status=JSON.parse(dec.decode(raw.bytes));
    if(status.protocol===2&&status.requestSha===requestSha)return status as {requestSha:string;failures:number;completedAt:string;audit?:{localChecked:number;localMissing:number;remoteRecovered:number;localDuplicates:number;download:boolean}};
   }
   progress('Aguardando agente Windows… '+(i*5)+'s');
   await new Promise(r=>setTimeout(r,5000));
  }
  return null;
 }
}
