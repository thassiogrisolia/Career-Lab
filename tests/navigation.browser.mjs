import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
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
  await page.goto(url);await page.locator('.login input').nth(0).fill('mock-token');await page.locator('.login input').nth(1).fill('mock-password-1234');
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
 await select('Agenda').click();
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.waitForFunction(()=>document.querySelector('#cl-view h2')?.textContent==='Agenda de estudos'&&!document.querySelector('#cl-view')?.dataset.transition);
 assert.deepEqual(errors,[]);await page.close();
 const mobile=await open({width:390,height:844},'no-preference');
 await mobile.page.locator('nav [data-menu="Cursos"]').click();
 assert.equal(await mobile.page.locator('#cl-view').getAttribute('data-transition'),null);
 assert.equal(await mobile.page.locator('.nav-indicator').isVisible(),false);
 assert.deepEqual(mobile.errors,[]);await mobile.page.close();
 console.log('Desktop reveal, rapid clicks, reduced motion and mobile navigation passed.');
}finally{await browser?.close();server.kill();}
