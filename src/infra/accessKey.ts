import {b64,unb64,buffer,openManifest} from './crypto.ts';
import type {Envelope} from '../domain/types.ts';
export const ACCESS_KEY='vault/access-key.json';
export class LegacyPasswordRequired extends Error {
 constructor(){super('Este cofre ainda usa senha. Informe a senha original uma última vez para migrar.');this.name='LegacyPasswordRequired'}
}
export async function createAccessKey(key:CryptoKey,salt:Uint8Array){
 const raw=new Uint8Array(await crypto.subtle.exportKey('raw',key));
 try{return {version:1,salt:b64(salt),key:b64(raw)}}finally{raw.fill(0)}
}
export async function keyFromAccess(value:unknown,salt:Uint8Array){
 if(!value||typeof value!=='object')throw Error('Registro de acesso inválido.');
 const x=value as {version?:number;salt?:string;key?:string};
 if(x.version!==1||typeof x.salt!=='string'||typeof x.key!=='string'||x.salt!==b64(salt))throw Error('Registro de acesso não corresponde ao cofre.');
 const raw=unb64(x.key);if(raw.length!==32)throw Error('Chave de acesso inválida.');
 try{return await crypto.subtle.importKey('raw',buffer(raw),'AES-GCM',false,['encrypt','decrypt'])}finally{raw.fill(0)}
}
export async function verifyAccess(value:unknown,envelope:Envelope){
 const key=await keyFromAccess(value,unb64(envelope.salt));
 const state=await openManifest(envelope,key,'vault/manifest.json');
 if(state?.schema!==1)throw Error('Cofre incompatível.');
 return {key,state};
}
