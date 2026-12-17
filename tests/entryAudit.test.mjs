import test from 'node:test';import assert from 'node:assert/strict';
import {prepareEntryAudit,prepareRecentRh,vaultReferences,missingProof,explicitCertificateFields} from '../src/domain/entryAudit.ts';
const c=(id,date,rh)=>({id,title:id,kind:'Individual',status:'Concluído',completedOn:date,category:'TIC e dados',docIds:[id],rhStatus:rh});
const d=(id,path='vault/documents/2026/'+id+'.bin')=>({id,courseId:id,path,name:id});
test('recent completions regardless of document integrity; explicit RH states and old records preserved',()=>{
 const s={radar:[],courses:[c('new','2026-12-17'),c('old','2026-12-16'),c('sent','2026-12-17','Enviado'),c('na','2026-12-17','Não se aplica'),c('missing','2026-12-17'),c('future','2026-12-18')],docs:[d('new'),d('old'),d('sent'),d('na'),d('future')]};
 const p=prepareEntryAudit(s,new Set(['new','old','sent','na','future']),'2026-12-17');
 assert.equal(p.changes,2);assert.equal(p.state.courses[0].rhStatus,'Pendente');assert.equal(s.courses[0].rhStatus,undefined);assert.equal(p.state.courses[1].rhStatus,undefined);assert.equal(p.state.courses[2].rhStatus,'Enviado');assert.equal(p.state.courses[3].rhStatus,'Não se aplica');assert.equal(p.state.courses[4].rhStatus,'Pendente');assert.equal(p.state.courses[5].rhStatus,undefined);assert.deepEqual(missingProof(s),['missing']);
 assert.equal(prepareEntryAudit(p.state,new Set(['new']),'2026-12-17').changes,0);
});
test('inventory includes active and archived references without unarchived placeholders',()=>{
 const s={docs:[d('a'),d('b','')],schoolDocs:[d('c')],recognitions:[d('d')],excludedDocs:[d('e')],archivedSchoolDocs:[d('f')]};
 assert.deepEqual(vaultReferences(s).map(x=>x.id),['a','c','d','e','f']);
});

import {inspectVault} from '../src/infra/entryAudit.ts';
test('remote check reads original data, records missing and orphan blobs, and preserves references',async()=>{
 const s={courses:[c('a','2026-12-17'),c('b','2026-12-17')],docs:[{...d('a'),size:1},{...d('b'),size:1}],archivedSchoolDocs:[{...d('old','vault/school-documents/old.bin'),size:1}]};
 const calls=[];const report=await inspectVault(s,{listDocumentPaths:async()=>[s.docs[0].path,s.archivedSchoolDocs[0].path,'orphan'],document:async(path,id)=>{calls.push(id);if(id==='b')throw Error('missing');return new Uint8Array([1]);}},()=>true);
 assert.equal(report.checked,4);assert.deepEqual([...report.verified].sort(),['a','old']);assert.equal(report.inventory,true);assert(report.issues.some(x=>x.includes('sem referência')));assert(report.issues.some(x=>x.includes('original no GitHub não confirmado')));assert.deepEqual(calls.sort(),['a','b','old','orphan']);
});

test('certificate metadata uses explicit minutes and completion, not issue date or hours-aula',()=>{assert.deepEqual(explicitCertificateFields('com carga horária de 40 minutos em 17/12/2026. São José, 18/12/2026'),{minutes:40,completedOn:'2026-12-17'});assert.deepEqual(explicitCertificateFields('carga horária de 15 horas-aula. Emitido em 17/12/2026'),{minutes:undefined,completedOn:undefined});});

test('login RH repair is independent of remote scan and idempotent',()=>{const s={courses:[c('new','2026-12-17'),c('sent','2026-12-17','Enviado'),c('old','2026-12-16'),{...c('other','2026-12-17'),kind:'Ministrado'}],docs:[]};const p=prepareRecentRh(s,'2026-12-17');assert.equal(p.changes,1);assert.equal(p.state.courses[0].rhStatus,'Pendente');assert.equal(p.state.courses[1].rhStatus,'Enviado');assert.equal(p.state.courses[2].rhStatus,undefined);assert.equal(p.state.courses[3].rhStatus,undefined);assert.equal(prepareRecentRh(p.state,'2026-12-17').changes,0);});
