import type {Envelope} from '../domain/types.ts';
export const buffer=(bytes:Uint8Array):ArrayBuffer=>new Uint8Array(bytes).buffer;
export const enc=new TextEncoder(),dec=new TextDecoder();
export function b64(a:Uint8Array){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
export function unb64(s:string){return Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0))}
export function random(n:number){return crypto.getRandomValues(new Uint8Array(n))}
export async function hash(b:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer(b)))).map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function keyFor(password:string,salt:Uint8Array,extractable=false){const k=await crypto.subtle.importKey('raw',buffer(enc.encode(password)),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:buffer(salt),iterations:600000},k,{name:'AES-GCM',length:256},extractable,['encrypt','decrypt'])}
export async function seal(data:Uint8Array,key:CryptoKey,path:string){const iv=random(12);const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:buffer(iv),additionalData:buffer(enc.encode(path))},key,buffer(data)));const out=new Uint8Array(iv.length+cipher.length);out.set(iv);out.set(cipher,12);return out}
export async function open(data:Uint8Array,key:CryptoKey,path:string){if(data.length<28)throw Error('Envelope inválido');return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buffer(data.slice(0,12)),additionalData:buffer(enc.encode(path))},key,buffer(data.slice(12))))}
export async function sealManifest(data:unknown,key:CryptoKey,salt:Uint8Array,path:string):Promise<Envelope>{const a=await seal(enc.encode(JSON.stringify(data)),key,path);return{version:1,salt:b64(salt),iv:b64(a.slice(0,12)),data:b64(a.slice(12))}}
export async function openManifest(e:Envelope,key:CryptoKey,path:string){if(e.version!==1)throw Error('Versão de cofre desconhecida');const a=unb64(e.iv),b=unb64(e.data),all=new Uint8Array(a.length+b.length);all.set(a);all.set(b,a.length);return JSON.parse(dec.decode(await open(all,key,path)))}
