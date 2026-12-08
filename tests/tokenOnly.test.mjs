import test from 'node:test';import assert from 'node:assert/strict';import {random,keyFor,sealManifest,openManifest,b64,seal,open} from '../src/infra/crypto.ts';import {createAccessKey,verifyAccess} from '../src/infra/accessKey.ts';import {isVaultPath} from '../src/domain/config.ts';
test('migration reuses legacy AES key, original manifest and document unchanged',async()=>{
 const salt=random(16),key=await keyFor('synthetic-password-1234',salt,true),state={schema:1,courses:[{id:'test'}]};
 const env=await sealManifest(state,key,salt,'vault/manifest.json');
 const path='vault/documents/2026/'+'a'.repeat(64)+'.bin',bytes=new TextEncoder().encode('sample');
 const doc=await seal(bytes,key,path),access=await createAccessKey(key,salt);
 const unlocked=await verifyAccess(access,env);assert.deepEqual(unlocked.state,state);assert.deepEqual(await open(doc,unlocked.key,path),bytes);
 await assert.rejects(verifyAccess({...access,salt:b64(random(16))},env));
 await assert.rejects(verifyAccess({...access,key:b64(random(32))},env));
 assert(isVaultPath('vault/access-key.json'));assert(!isVaultPath('public/access-key.json'));
 assert.deepEqual(await openManifest(env,await keyFor('synthetic-password-1234',salt),'vault/manifest.json'),state);
});
