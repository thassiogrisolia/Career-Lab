import {keyFor,random,sealManifest,openManifest,unb64} from './crypto.ts';
import type {Envelope} from '../domain/types.ts';
const STORAGE='career-lab.remembered-device.v1', CONTEXT='career-lab/device-token/v1';
export async function encryptDeviceToken(token:string,password:string){
 if(!token.trim()||password.length<12)throw Error('Credenciais incompletas.');
 const salt=random(16);return sealManifest({token:token.trim()},await keyFor(password,salt),salt,CONTEXT);
}
export async function decryptDeviceToken(envelope:Envelope,password:string){
 const salt=unb64(envelope.salt);
 if(salt.length!==16)throw Error('Registro de dispositivo inválido.');
 const value=await openManifest(envelope,await keyFor(password,salt),CONTEXT);
 if(typeof value?.token!=='string'||!value.token.trim())throw Error('Token salvo inválido.');
 return value.token as string;
}
export function rememberedDevice(){try{return !!localStorage.getItem(STORAGE)}catch{return false}}
export function forgetDevice(){localStorage.removeItem(STORAGE);localStorage.removeItem(SIMPLE)}
export async function rememberDevice(token:string,password:string){const envelope=await encryptDeviceToken(token,password);localStorage.setItem(STORAGE,JSON.stringify(envelope))}
export async function recoverDevice(password:string){
 const raw=localStorage.getItem(STORAGE);if(!raw)throw Error('Nenhum token salvo neste dispositivo.');
 try{return await decryptDeviceToken(JSON.parse(raw),password)}catch{throw Error('Não foi possível desbloquear o token salvo. Confira sua senha ou use Trocar token.')}
}

const SIMPLE='career-lab.remembered-device.token.v2';
const AUTO_PAUSED='career-lab.auto-login-paused.v1';
let pausedInMemory=false;
/** Explicit sign-out pauses automatic entry in this tab, not device trust. */
export function automaticLoginAllowed(){try{return !pausedInMemory&&sessionStorage.getItem(AUTO_PAUSED)!=='1'}catch{return !pausedInMemory}}
export function pauseAutomaticLogin(){pausedInMemory=true;try{sessionStorage.setItem(AUTO_PAUSED,'1')}catch{}}
export function resumeAutomaticLogin(){pausedInMemory=false;try{sessionStorage.removeItem(AUTO_PAUSED)}catch{}}
export function simpleRemembered(){try{return !!localStorage.getItem(SIMPLE)}catch{return false}}
async function deviceKey():Promise<CryptoKey>{
 const generated=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('CareerLabDeviceKeys',1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('keys')};
  request.onerror=()=>reject(Error('Armazenamento seguro indisponível.'));
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('keys','readwrite'),store=tx.objectStore('keys'),get=store.get('token-v2');
   let key:CryptoKey=generated;
   get.onsuccess=()=>{if(get.result)key=get.result as CryptoKey;else store.put(generated,'token-v2')};
   tx.oncomplete=()=>{db.close();resolve(key)};
   tx.onerror=()=>{db.close();reject(Error('Falha no armazenamento local.'))};
   tx.onabort=()=>{db.close();reject(Error('Armazenamento cancelado.'))};
  };
 });
}
export async function rememberSimpleDevice(token:string){
 if(!token.trim())throw Error('Token ausente.');
 const key=await deviceKey(),salt=random(16);
 const encrypted=await sealManifest({token:token.trim()},key,salt,'career-lab/device-token/v2');
 localStorage.setItem(SIMPLE,JSON.stringify(encrypted));
 localStorage.removeItem(STORAGE);
}
export async function recoverSimpleDevice(){
 const raw=localStorage.getItem(SIMPLE);if(!raw)throw Error('Nenhum token associado.');
 try{const v=await openManifest(JSON.parse(raw),await deviceKey(),'career-lab/device-token/v2');if(typeof v?.token!=='string'||!v.token.trim())throw Error();return v.token as string}catch{throw Error('Não foi possível recuperar o token. Escolha Trocar token.')}
}
