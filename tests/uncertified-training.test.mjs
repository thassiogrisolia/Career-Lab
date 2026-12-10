import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState} from '../src/domain/radar.ts';
import {stats} from '../src/domain/courses.ts';
import {cvModel} from '../src/domain/curriculum.ts';
import {executiveModel} from '../src/domain/executive.ts';
import {historyStage,importTrajectory,validateHistorical} from '../src/domain/trajectory.ts';
test('training without issued certificate is distinct from missing documentation and excluded from course totals',()=>{const original=emptyState();const s=importTrajectory(original,JSON.stringify({schema:1,training:[{title:'Treinamento de teste',institution:'Fornecedor',year:'2023',status:'Sem certificação emitida',corporateTraining:{period:'2023-12',modality:'Videoconferência',contractor:'Empresa',instructor:'Instrutor',skills:['Radiocomunicação']}}]})).state;const t=s.profile.historicalTraining[0];assert.equal(historyStage(s,t),'Sem certificação emitida');assert.deepEqual(stats(original),stats(s));const cv=cvModel(s,'complete');assert.ok(cv.sections.find(x=>x.title==='Treinamentos técnicos não certificados').lines[0].includes('autodeclarado'));assert.ok(cv.sections.find(x=>x.title==='Competências').lines.includes('Radiocomunicação'));assert.ok(executiveModel(s).sections.some(x=>x.title==='Treinamentos técnicos não certificados'));assert.throws(()=>validateHistorical({...t,courseId:'fake'},s))});
