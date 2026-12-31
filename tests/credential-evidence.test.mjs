import test from 'node:test';
import assert from 'node:assert/strict';
import {detectCredentialEvidence,suggestedCredential,planCredentialAudit} from '../src/domain/credentialEvidence.ts';
import {emptyState} from '../src/domain/radar.ts';
import {blankCourse,stats} from '../src/domain/courses.ts';
import {showcaseCredential} from '../src/domain/credentials.ts';
const proof=t=>detectCredentialEvidence(t);
test('distinguish completion, participation and ordinary mention of certification',()=>{
 assert.equal(suggestedCredential(proof('Certificado de conclusão. Idioma do curso: Português')).kind,'certificate');
 assert.equal(suggestedCredential(proof('Certificado de participação em seminário')).kind,'participation');
 assert.equal(suggestedCredential(proof('Programa de curso: certificação profissional e selo digital')),undefined);
 assert.equal(suggestedCredential(proof('Certificado de conclusão. Certificado de participação')),undefined);
 assert.equal(suggestedCredential(proof('Certifica que Maria concluiu o curso')).kind,'certificate');
 assert.equal(suggestedCredential(proof('Certificate of completion')).language,undefined);
 assert.equal(showcaseCredential({kind:'participation'}),false);
});
test('all missing and previously classified rows reviewed; preserve hours, RH and existing credential on conflict',()=>{
 const s=emptyState();s.courses=[{...blankCourse('a'),status:'Concluído',title:'A',minutes:60,docIds:['x'],rhStatus:'Enviado'},{...blankCourse('b'),status:'Concluído',title:'B',docIds:['y'],credential:{kind:'badge',shareProof:true}},{...blankCourse('c'),status:'Concluído',title:'C',docIds:['z']},{...blankCourse('d'),status:'Concluído',title:'D',docIds:['q','r']}];
 s.docs=['x','y','z','q','r'].map((id,i)=>({id,courseId:['a','b','c','d','d'][i],path:'private',name:id}));
 const evidence=new Map([['x',proof('Certificado de conclusão. Idioma do curso: Português')],['y',proof('Certificado de conclusão')],['q',proof('Certificado de conclusão')],['r',proof('Certificado de participação')]]);
 const result=planCredentialAudit(s,evidence,5);
 assert.equal(result.rows.length,4);assert.equal(result.changes,1);assert.equal(result.state.courses[0].credential.kind,'certificate');assert.equal(result.state.courses[0].rhStatus,'Enviado');assert.equal(result.state.courses[1].credential.kind,'badge');assert.equal(result.state.courses[2].credential,undefined);assert.equal(result.state.courses[3].credential,undefined);assert.equal(result.unreadable,1);assert.deepEqual(stats(result.state),stats(s));assert.equal(s.courses[0].credential,undefined);assert.equal(planCredentialAudit(result.state,evidence).changes,0);
});
