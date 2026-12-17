import test from 'node:test';import assert from 'node:assert/strict';
import {prepareEntryAudit,vaultReferences,missingProof} from '../src/domain/entryAudit.ts';
const c=(id,date,rh)=>({id,title:id,kind:'Individual',status:'Concluído',completedOn:date,category:'TIC e dados',docIds:[id],rhStatus:rh});
const d=(id,path='vault/documents/2026/'+id+'.bin')=>({id,courseId:id,path,name:id});
test('recent verified courses only; explicit RH states and old records preserved',()=>{
 const s={courses:[c('new','2026-12-17'),c('old','2026-12-16'),c('sent','2026-12-17','Enviado'),c('na','2026-12-17','Não se aplica'),c('missing','2026-12-17'),c('future','2026-12-18')],docs:[d('new'),d('old'),d('sent'),d('na'),d('future')]};
 const p=prepareEntryAudit(s,new Set(['new','old','sent','na','future']),'2026-12-17');
 assert.equal(p.changes,1);assert.equal(p.state.courses[0].rhStatus,'Pendente');assert.equal(s.courses[0].rhStatus,undefined);assert.equal(p.state.courses[1].rhStatus,undefined);assert.equal(p.state.courses[2].rhStatus,'Enviado');assert.equal(p.state.courses[3].rhStatus,'Não se aplica');assert.equal(p.state.courses[4].rhStatus,undefined);assert.equal(p.state.courses[5].rhStatus,undefined);assert.deepEqual(missingProof(s),['missing']);
 assert.equal(prepareEntryAudit(p.state,new Set(['new']),'2026-12-17').changes,0);
});
test('inventory includes active and archived references without unarchived placeholders',()=>{
 const s={docs:[d('a'),d('b','')],schoolDocs:[d('c')],recognitions:[d('d')],excludedDocs:[d('e')],archivedSchoolDocs:[d('f')]};
 assert.deepEqual(vaultReferences(s).map(x=>x.id),['a','c','d','e','f']);
});
