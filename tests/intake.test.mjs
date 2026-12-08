import test from 'node:test';import assert from 'node:assert/strict';
import {encryptDeviceToken,decryptDeviceToken} from '../src/infra/device.ts';
import {suggestCertificate,certificateYear,documentPath,validDate} from '../src/domain/certificateIntake.ts';
test('remembered token is encrypted and requires the original password',async()=>{
 const token='test-token-not-real',password='test-password-123';
 const a=await encryptDeviceToken(token,password),b=await encryptDeviceToken(token,password);
 assert(!JSON.stringify(a).includes(token));assert.notEqual(a.salt,b.salt);
 assert.equal(await decryptDeviceToken(a,password),token);
 await assert.rejects(()=>decryptDeviceToken(a,'wrong-password-123'));
});
test('certificate suggestion and annual path',()=>{
 const s=suggestCertificate('Curso.pdf','Conasa. Carga horária de 0:20h. Certificado emitido em 4 de junho de 2025','https://example.org/validate');
 assert.equal(s.completedOn,'2025-06-04');assert.equal(s.minutes,20);assert.equal(s.institution,'Conasa');
 assert.equal(certificateYear(s.completedOn),'2025');assert.equal(validDate('2026-02-31'),false);
 assert.throws(()=>certificateYear(''));assert.throws(()=>documentPath('0000','a'.repeat(64)));
 assert.equal(documentPath('2025','a'.repeat(64)),'vault/documents/2025/'+'a'.repeat(64)+'.bin');
});
