import test from 'node:test';import assert from 'node:assert/strict';import {profileText,approvedProfileTranslations} from '../src/domain/profileLanguage.ts';
test('language defaults preserve the source and English labels are translated',()=>{assert.equal(profileText('Competências','pt'),'Competências');assert.equal(profileText('Competências','en'),'Skills');assert.equal(profileText('texto pessoal','en'),'texto pessoal');assert.equal(profileText('texto pessoal','en',[{source:'texto pessoal',english:'personal text'}]),'personal text')});
test('only translation entries for actually presented content are included',()=>{const cv={headline:'public title',sections:[],employment:[],groups:[],featured:[],taught:[]};assert.deepEqual(approvedProfileTranslations(cv,[{source:'public title',english:'title'},{source:'private',english:'secret'}]),[{source:'public title',english:'title'}])});

import {translationBatch,mergeTranslationBatch} from '../src/domain/profileLanguage.ts';
test('technical terms and translation batch validation',()=>{assert.equal(profileText('Gestão de fornecedores','en'),'Supplier management');assert.equal(profileText('Tecnologia da Informação','en'),'Information Technology');assert.equal(profileText('11/12/2026','en'),'12/11/2026');const cv={headline:'Custom text',sections:[],employment:[],groups:[],featured:[],taught:[]};const batch=translationBatch(cv);assert.deepEqual(batch.entries,[{source:'Custom text',english:''}]);batch.entries[0].english='Reviewed translation';assert.deepEqual(mergeTranslationBatch(cv,[{source:'other',english:'kept'}],JSON.stringify(batch)),[{source:'other',english:'kept'},{source:'Custom text',english:'Reviewed translation'}]);batch.entries.push({source:'private',english:'no'});assert.throws(()=>mergeTranslationBatch(cv,[],JSON.stringify(batch)));});

import {translationReviewed} from '../src/domain/profileLanguage.ts';
test('untranslated compounds remain pending and glossary covers common professional terms',()=>{assert.equal(profileText('Controle de acesso','en'),'Access control');assert.equal(profileText('Técnico em Automação e TI','en'),'IT and Automation Technician');assert.equal(profileText('Conduta Ética no Ambiente de Trabalho','en'),'Ethical conduct in the workplace');assert.equal(translationReviewed('Latim — Seis meses de estudos · Instituição não revisada'),false);assert.equal(translationReviewed('Latim — Seis meses de estudos'),true);assert.equal(translationReviewed('texto privado',[{source:'texto privado',english:'private text'}]),true);assert.equal(translationReviewed('1h 00min'),true);});

import {groupSkills} from '../src/domain/skillsMap.ts';
import {buildSkillSphere} from '../src/domain/skillSphere.ts';
test('public procurement groups and application links are bilingual, without duplicate nodes',()=>{
 const procurement=['Licitações e contratos administrativos','Pregão presencial e eletrônico','Compras públicas'];
 const skills=[...procurement,'Compras públicas','Gestão de fornecedores','Auditoria','Orçamento','Python'];
 const business=groupSkills(skills).find(g=>g.id==='business');
 for(const name of procurement)assert.ok(business.skills.includes(name));
 const graph=buildSkillSphere(skills);
 assert.equal(graph.nodes.length,7);
 const edge=(a,b)=>graph.edges.find(e=>(e.a===a&&e.b===b)||(e.a===b&&e.b===a));
 const id='compras publicas';
 for(const [other,reason] of [['pregao presencial e eletronico','Procedimentos de contratação pública'],['auditoria','Conformidade e rastreabilidade nas contratações'],['orcamento','Planejamento e aplicação de recursos nas compras públicas'],['gestao de fornecedores','Processos de seleção de fornecedores e negociação']]){
  assert.equal(edge(id,other)?.type,'application');assert.equal(edge(id,other)?.reason,reason);assert.notEqual(profileText(reason,'en'),reason);
 }
 assert.equal(edge(id,'python'),undefined);
 for(const label of procurement)assert.notEqual(profileText(label,'en'),label);
});

test('industrial interface and controller skills stay in automation and connect thematically',()=>{
 const skills=['Interface homem-máquina (IHM)','CLP','Criação de telas de IHM','Registro de dados (Data Logging)','Entradas e saídas digitais e analógicas (CLP)','Portas e protocolos de comunicação industrial','Programação de CLP','Python'];
 const graph=buildSkillSphere(skills);
 const edge=(a,b)=>graph.edges.find(e=>(e.a===a&&e.b===b)||(e.a===b&&e.b===a));
 const ihm='interface homem maquina ihm';
 assert.equal(graph.nodes.find(n=>n.id===ihm)?.group,'automation');
 assert.equal(graph.nodes.find(n=>n.id==='programacao de clp')?.group,'automation');
 for(const [a,b] of [[ihm,'clp'],[ihm,'registro de dados data logging'],['clp','portas e protocolos de comunicacao industrial']]){
  const e=edge(a,b);assert.equal(e?.type,'application');assert.notEqual(profileText(e.reason,'en'),e.reason);
 }
 assert.equal(edge(ihm,'python'),undefined);
});

test('controller programming and structured text remain in the automation group',()=>{
 const graph=buildSkillSphere(['CLP','Programação Ladder','Programação em texto estruturado (ST)','GX Works3 (CLP)','Python']);
 for(const n of graph.nodes.filter(n=>n.id!=='python'))assert.equal(n.group,'automation');
 assert.ok(graph.edges.some(e=>[e.a,e.b].includes('clp')&&[e.a,e.b].includes('programacao em texto estruturado st')&&e.type==='application'));
 for(const title of ['IHM para Iniciantes','CLP para Iniciantes','Programação Ladder','Programação em texto estruturado (ST)'])assert.notEqual(profileText(title,'en'),title);
});
