import {b64,unb64} from './crypto.ts';
import {DATA_REPOSITORY,isPrivateDataRepository,isVaultPath} from '../domain/config.ts';

/** Only this adapter may read/write encrypted data on GitHub. */
export class GitHubStore {
 readonly repo=DATA_REPOSITORY;
 constructor(private token:string){}
 private async req(path:string,init:RequestInit={}){
  return fetch('https://api.github.com/repos/'+this.repo+path,{...init,...(!init.method||init.method==='GET'?{signal:AbortSignal.timeout(path===''||path.endsWith('/manifest.json')?120000:45000)}:{}),cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+this.token,'X-GitHub-Api-Version':'2022-11-28',...(init.headers||{})}});
 }
 async verify(){
  const r=await this.req('');
  if(!r.ok)throw Error('Sem acesso ao Career-Lab-Data: HTTP '+r.status+'. Confira o repositório privado e as permissões do token.');
  const d=await r.json();
  if(!isPrivateDataRepository(d))throw Error('Armazenamento recusado: Career-Lab-Data deve existir, ser privado e não estar arquivado.');
  return d as {default_branch?:string};
 }
 async listDocumentPaths(){
  const meta=await this.verify();if(!meta.default_branch)throw Error('Branch privado não identificado.');
  const r=await this.req('/git/trees/'+encodeURIComponent(meta.default_branch)+'?recursive=1');if(!r.ok)throw Error('Inventário GitHub indisponível.');
  const j=await r.json();if(j.truncated||!Array.isArray(j.tree))throw Error('Inventário incompleto.');
  return (j.tree as {path:string;type:string}[]).filter(x=>x.type==='blob'&&x.path.endsWith('.bin')&&isVaultPath(x.path)).map(x=>x.path);
 }
 private url(path:string){
  if(!isVaultPath(path))throw Error('Caminho fora do cofre autorizado.');
  return '/contents/'+path.split('/').map(encodeURIComponent).join('/');
 }
 async read(path:string){
  const u=this.url(path),r=await this.req(u);
  if(r.status===404)return null;
  if(!r.ok)throw Error('Falha na leitura: HTTP '+r.status);
  const j=await r.json();
  if(j.encoding==='base64')return {sha:j.sha as string,bytes:unb64(j.content)};
  const raw=await this.req(u,{headers:{Accept:'application/vnd.github.raw+json'}});
  if(!raw.ok)throw Error('Falha ao ler documento');
  return{sha:j.sha as string,bytes:new Uint8Array(await raw.arrayBuffer())};
 }
 async put(path:string,bytes:Uint8Array,sha?:string){
  const u=this.url(path);await this.verify();
  const r=await this.req(u,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Career Lab: atualizar cofre criptografado',content:b64(bytes),...(sha?{sha}:{})})});
  if(!r.ok)throw Error('Não foi possível salvar (HTTP '+r.status+'). Se houve alteração em outro dispositivo, sincronize antes de tentar novamente.');
  return (await r.json()).content.sha as string;
 }
}
