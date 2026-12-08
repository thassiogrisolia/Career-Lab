import {b64,unb64} from './crypto.ts';
export class GitHubStore{
 readonly repo='thassiogrisolia/Career-Lab';constructor(private token:string){}
 private async req(path:string,init:RequestInit={}){return fetch('https://api.github.com/repos/'+this.repo+path,{...init,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+this.token,'X-GitHub-Api-Version':'2022-11-28',...(init.headers||{})}})}
 async verify(){const r=await this.req('');if(!r.ok)throw Error('Sem acesso ao Career-Lab: HTTP '+r.status);const d=await r.json();if(!d.private)throw Error('O repositório precisa ser privado.');}
 private url(path:string){return '/contents/'+path.split('/').map(encodeURIComponent).join('/')}
 async read(path:string){const r=await this.req(this.url(path));if(r.status===404)return null;if(!r.ok)throw Error('Falha na leitura: HTTP '+r.status);const j=await r.json();if(j.encoding==='base64')return {sha:j.sha as string,bytes:unb64(j.content)};const raw=await this.req(this.url(path),{headers:{Accept:'application/vnd.github.raw+json'}});if(!raw.ok)throw Error('Falha ao ler documento');return{sha:j.sha as string,bytes:new Uint8Array(await raw.arrayBuffer())}}
 async put(path:string,bytes:Uint8Array,sha?:string){await this.verify();const r=await this.req(this.url(path),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Career Lab: atualizar cofre criptografado',content:b64(bytes),...(sha?{sha}:{})})});if(!r.ok)throw Error('Não foi possível salvar (HTTP '+r.status+'). Se houve alteração em outro dispositivo, sincronize antes de tentar novamente.');return (await r.json()).content.sha as string}
}
