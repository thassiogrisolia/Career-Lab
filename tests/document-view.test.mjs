import test from 'node:test';
import assert from 'node:assert/strict';
import {readingRotation,fitPage,quarterTurn} from '../src/domain/documentView.ts';
const text=(transform)=>[{str:'Certificado de conclusão de treinamento',transform,dir:'ltr'}];
test('honors metadata and uses text baseline to correct sideways and upside down pages',()=>{
 const v=[1,0,0,-1,0,0];
 assert.deepEqual(readingRotation(text([1,0,0,1,0,0]),v,0),{rotation:0,reliable:true});
 assert.equal(readingRotation(text([0,1,-1,0,0,0]),v,0).rotation,90);
 assert.equal(readingRotation(text([0,-1,1,0,0,0]),v,0).rotation,270);
 assert.equal(readingRotation(text([-1,0,0,-1,0,0]),v,0).rotation,180);
 assert.deepEqual(readingRotation(text([0,1,-1,0,0,0]),[0,1,1,0,0,0],90),{rotation:90,reliable:true});
 assert.deepEqual(readingRotation([],v,90),{rotation:90,reliable:false});
 assert.equal(readingRotation([...text([1,0,0,1,0,0]),...text([0,1,-1,0,0,0])],v,0).reliable,false);
 assert.equal(quarterTurn(-90),270);
});
test('portrait and landscape fit mobile page or width without stretching and pixel budget is bounded',()=>{
 for(const [w,h] of [[595,842],[842,595]]){const r=fitPage(w,h,350,510,'page',1,3);assert.ok(r.cssWidth<=350.0001&&r.cssHeight<=510.0001);assert.ok(Math.abs(r.cssWidth/r.cssHeight-w/h)<1e-9);const width=fitPage(w,h,350,510,'width',1,3);assert.ok(Math.abs(width.cssWidth-350)<1e-9)}
 const r=fitPage(842,595,1200,800,'page',5,4);assert.ok(r.pixelWidth*r.pixelHeight<=12000000);
});
