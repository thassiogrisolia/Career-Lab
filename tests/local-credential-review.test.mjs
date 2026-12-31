import test from 'node:test';
import assert from 'node:assert/strict';
import {planLocalCredentialReview,parseLocalCredentialReview} from '../src/domain/localCredentialReview.ts';
import {emptyState} from '../src/domain/radar.ts';
import {blankCourse,stats} from '../src/domain/courses.ts';
import {showcaseCredential} from '../src/domain/credentials.ts';
const id=n=>String(n).repeat(64);
const c=(id,docs,extra={})=>({...blankCourse(id),title:id,status:'Concluído',minutes:120,rhStatus:'Enviado',docIds:docs,...extra});
const d=(n,courseId)=>({name:'doc',id:id(n),courseId,path:'vault/documents/2020/'+id(n)+'.bin'});
test('only linked exact SHA, preserve other data, record holds and supporting source',()=>{
 const s=emptyState();s.courses=[c('a',[id(1),id(2)]),c('b',[id(3)]),c('c',[id(4)],{credential:{kind:'badge'}}),c('d',[id(5),id(6)])];s.docs=[d(1,'a'),d(2,'a'),d(3,'b'),d(4,'c'),d(5,'d'),d(6,'d')];
 const review=parseLocalCredentialReview(JSON.stringify({schema:1,documents:[{sha256:id(1),kind:'certificate'},{sha256:id(2),kind:null},{sha256:id(3),kind:'participation',hold:true,observation:'Titular ausente'},{sha256:id(4),kind:'certificate'},{sha256:id(5),kind:'certificate'},{sha256:id(7),kind:'declaration'}]}));
 const r=planLocalCredentialReview(s,review);assert.equal(r.matched,5);assert.equal(r.unmatched,1);assert.equal(r.changes,1);assert.equal(r.state.courses[0].credential.kind,'certificate');assert.equal(r.state.courses[1].credential,undefined);assert.equal(r.state.courses[2].credential.kind,'badge');assert.equal(r.state.courses[3].credential,undefined);assert.equal(r.state.credentialReviews.b.outcome,'held');assert.deepEqual(stats(s),stats(r.state));assert.equal(s.courses[0].credential,undefined);
 assert.equal(planLocalCredentialReview(r.state,review).changes,0);assert.equal(showcaseCredential({kind:'declaration'}),false);
});
test('reject duplicate hashes and ambiguous links',()=>{const s=emptyState();s.courses=[c('a',[id(1)]),c('b',[id(1)])];s.docs=[d(1,'a')];assert.equal(planLocalCredentialReview(s,{schema:1,documents:[{sha256:id(1),kind:'certificate'}]}).changes,0);assert.throws(()=>parseLocalCredentialReview(JSON.stringify({schema:1,documents:[{sha256:id(1),kind:'certificate'},{sha256:id(1),kind:'certificate'}]})));});
