import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import JSZip from 'jszip';
const url='http://127.0.0.1:4173/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'});
let browser;
try {
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({headless:true});
 async function open(viewport,reducedMotion){
  const page=await browser.newPage({viewport,reducedMotion});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https:\/\/api\.github\.com\//,async route=>{
   const req=route.request(),u=new URL(req.url()),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Content-Type':'application/json'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   assert.equal(req.method(),'GET','no real writes in browser test');
   if(u.pathname==='/repos/thassiogrisolia/Career-Lab-Data')return route.fulfill({status:200,headers,body:JSON.stringify({private:true,full_name:'thassiogrisolia/Career-Lab-Data',archived:false})});
   return route.fulfill({status:404,headers,body:'{}'});
  });
  await page.goto(url);await page.locator('.brand .app-version').getByText('v1.5.2',{exact:true}).waitFor();await page.locator('[name=career-github-token]').fill('mock-token');await page.getByRole('button',{name:'Entrar',exact:true}).click();await page.locator('[name=career-vault-password]').fill('mock-password-1234');
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.locator('nav.cl-nav').waitFor();return {page,errors};
 }
 const {page,errors}=await open({width:1366,height:750},'no-preference');
 const select=(name)=>page.locator('nav [data-menu="'+name+'"]');
 const view=page.locator('#cl-view');
 await select('Cursos').click();
 await page.waitForFunction(()=>document.querySelector('#cl-view')?.dataset.transition==='entering');
 const frames=await view.evaluate(e=>e.getAnimations().flatMap(a=>a.effect.getKeyframes()));
 assert(frames.some(k=>String(k.clipPath).includes('76%')));
 await page.waitForFunction(()=>!document.querySelector('#cl-view')?.dataset.transition);
 assert.equal(await view.locator('h2').first().textContent(),'Cursos e qualificações');
 await page.evaluate(()=>{for(const n of ['Radar','Auditoria','Perfil'])document.querySelector('nav [data-menu="'+n+'"]').click();});
 await page.waitForFunction(()=>document.querySelector('#cl-view h2')?.textContent==='Perfil profissional'&&!document.querySelector('#cl-view')?.dataset.transition);
 assert.equal(await page.locator('nav [aria-current=page]').count(),1);
 assert.equal(await page.locator('nav [aria-current=page]').getAttribute('data-menu'),'Perfil');
 assert.equal(await page.locator('.nav-indicator').count(),1);
 await page.getByRole('button',{name:'Trajetória e histórico',exact:true}).click();
 await page.getByRole('textbox',{name:'JSON de trajetória'}).fill(JSON.stringify({schema:1,employment:[{company:'Empresa de teste',role:'Técnico',start:'2010',end:'2015',progression:[{role:'Técnico Júnior',start:'2010',end:'2013'},{role:'Técnico Pleno',start:'2013',end:'2015'}]}],languages:[{language:'Idioma A',level:'Nativo',source:'A'},{language:'Idioma B',level:'Intermediário',source:'Descrição de teste mais longa para validar alinhamento'}]}));
 await page.getByRole('button',{name:'Importar histórico privado',exact:true}).click();
 await page.getByText('Promoção profissional',{exact:true}).waitFor();
 const positions=await page.locator('.career-record .career-actions button:first-child').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().left));
 assert.equal(positions.length,2);assert(Math.abs(positions[0]-positions[1])<1);
 await select('Currículo').click();
 await page.getByText('Promoção profissional',{exact:true}).waitFor();
 await select('Acadêmico').click();
 await page.getByRole('heading',{name:'Comprovantes escolares',exact:false}).waitFor();
 await page.getByRole('heading',{name:'Ensino Fundamental',exact:true}).waitFor();
 await page.getByRole('heading',{name:'Ensino Médio',exact:true}).waitFor();
 await page.getByRole('button',{name:'Radar acadêmico',exact:true}).click();
 await page.getByRole('heading',{name:'Radar acadêmico — MBA, especialização e mestrado'}).waitFor();
 await select('Agenda').click();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>document.querySelector('#cl-view h2')?.textContent==='Agenda de estudos'&&!document.querySelector('#cl-view')?.dataset.transition);
 // Reproduce prefixed XML and absolute relationship targets, without personal data.
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 z.file('_rels/.rels','<Relationships xmlns="'+pkg+'"><Relationship Id="r1" Type="'+rel+'/officeDocument" Target="/xl/workbook.xml"/></Relationships>');
 z.file('xl/workbook.xml','<x:workbook xmlns:x="'+ns+'" xmlns:r="'+rel+'"><x:sheets><x:sheet name="Cursos" sheetId="1" r:id="R1"/><x:sheet name="Auditoria" sheetId="2" r:id="R2"/></x:sheets></x:workbook>');
 z.file('xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pkg+'"><Relationship Id="R1" Type="'+rel+'/worksheet" Target="/xl/worksheets/sheet1.xml"/><Relationship Id="R2" Type="'+rel+'/worksheet" Target="/xl/worksheets/sheet2.xml"/></Relationships>');
 const cell=(ref,v,type='str')=>'<x:c r="'+ref+'" t="'+type+'"><x:v>'+v+'</x:v></x:c>';
 const row=(n,c)=>'<x:row r="'+n+'">'+c.join('')+'</x:row>';
 const sheet=rows=>'<x:worksheet xmlns:x="'+ns+'"><x:sheetData>'+rows.join('')+'</x:sheetData></x:worksheet>';
 z.file('xl/worksheets/sheet1.xml',sheet([row(1,[cell('A1','ID'),cell('F1','Minutos')]),row(2,[cell('A2','1','n'),cell('B2','Curso de teste'),cell('C2','TIC e dados'),cell('D2','Emissor teste'),cell('E2','46000','n'),cell('F2','90','n'),cell('I2','Individual')])]));
 z.file('xl/worksheets/sheet2.xml',sheet([row(10,[cell('K10','SHA-256 do arquivo')]),row(11,[cell('A11','1','n'),cell('C11','Conferido'),cell('I11','teste.pdf'),cell('K11','a'.repeat(64))])]));
 const bytes=await z.generateAsync({type:'nodebuffer'});
 await select('Configurações').click();
 await page.locator('input[accept=".xlsx"]').setInputFiles({name:'prefixed-test.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('.status')?.textContent?.includes('Planilha importada'));
 await select('Painel').click();
 await page.waitForFunction(()=>document.querySelector('.kpis')?.textContent?.includes('1h 30min'));
 await select('Auditoria').click();
 await page.getByText('teste.pdf',{exact:true}).waitFor();
 // Reuse the existing public presenter portrait locally and retain empty-profile initials.
 await select('Perfil').click();
 await page.getByText('Nome completo',{exact:true}).waitFor();
 assert.equal(await page.locator('.profile-avatar img').count(),0);
 await page.locator('.formgrid input').first().fill('Perfil de teste');
 await page.waitForFunction(()=>{const img=document.querySelector('.profile-avatar img');return img?.complete&&img.naturalWidth>0});
 await select('Painel').click();
 await page.waitForFunction(()=>{const img=document.querySelector('.profile-avatar img');return img?.complete&&img.naturalWidth>0});
 assert.deepEqual(errors,[]);await page.close();
 const mobile=await open({width:390,height:844},'no-preference');
 await mobile.page.locator('nav [data-menu="Cursos"]').click();
 assert.equal(await mobile.page.locator('#cl-view').getAttribute('data-transition'),null);
 assert.equal(await mobile.page.locator('.nav-indicator').isVisible(),false);
 assert.deepEqual(mobile.errors,[]);await mobile.page.close();
 console.log('Desktop reveal, rapid clicks, reduced motion and mobile navigation passed.');
}finally{await browser?.close();server.kill();}
