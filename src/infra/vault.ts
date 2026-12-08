import type {State,Envelope} from '../domain/types.ts';
import {emptyState} from '../domain/radar.ts';
import {GitHubStore} from './github.ts';
import {enc,dec,random,keyFor,seal,open,sealManifest,openManifest,unb64,hash} from './crypto.ts';
const MANIFEST='vault/manifest.json';
const SYNC_STATUS='vault/sync-status.json';
function validatePath(path:string,id:string){
 const m=path.match(/^vault\/documents\/(\d{4})\/([a-f0-9]{64})\.bin$/);
 if(!m||m[2]!==id)throw Error('Caminho de documento inválido');
}
export class Vault {
 private constructor(private store:GitHubStore,private key:CryptoKey,private salt:Uint8Array,private sha:string|undefined){}
 static async unlock(token:string,password:string){
  if(password.length<12)throw Error('Senha de cofre: use pelo menos 12 caracteres.');
  const store=new GitHubStore(token);await store.verify();
  const raw=await store.read(MANIFEST);
  const envelope=raw?JSON.parse(dec.decode(raw.bytes)) as Envelope:null;
  const salt=envelope?unb64(envelope.salt):random(16);
  const key=await keyFor(password,salt);
  const vault=new Vault(store,key,salt,raw?.sha);
  const state=envelope?await openManifest(envelope,key,MANIFEST) as State:emptyState();
  if(state.schema!==1)throw Error('Schema desconhecido');
  return {vault,state};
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
 async requestSync(){
  const path='vault/sync-request.json';
  const prev=await this.store.read(path);
  return this.store.put(path,enc.encode(JSON.stringify({requestedAt:new Date().toISOString()})),prev?.sha);
 }
 async waitForSync(requestSha:string,progress:(message:string)=>void){
  for(let i=0;i<18;i++){
   const raw=await this.store.read(SYNC_STATUS);
   if(raw){
    const status=JSON.parse(dec.decode(raw.bytes));
    if(status.requestSha===requestSha)return status as {requestSha:string;failures:number;completedAt:string};
   }
   progress('Aguardando agente Windows… '+(i*5)+'s');
   await new Promise(r=>setTimeout(r,5000));
  }
  return null;
 }
}
