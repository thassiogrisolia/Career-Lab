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
export function forgetDevice(){localStorage.removeItem(STORAGE)}
export async function rememberDevice(token:string,password:string){const envelope=await encryptDeviceToken(token,password);localStorage.setItem(STORAGE,JSON.stringify(envelope))}
export async function recoverDevice(password:string){
 const raw=localStorage.getItem(STORAGE);if(!raw)throw Error('Nenhum token salvo neste dispositivo.');
 try{return await decryptDeviceToken(JSON.parse(raw),password)}catch{throw Error('Não foi possível desbloquear o token salvo. Confira sua senha ou use Trocar token.')}
}
