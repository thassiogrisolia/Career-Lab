import test from 'node:test';import assert from 'node:assert/strict';
import {EXIT_OPTIONS,ENTER_OPTIONS,enterFrames,exitFrames,anchor} from '../src/ui/menuMotion.ts';
test('Matrix Lab navigation motion contract',()=>{
 assert.equal(EXIT_OPTIONS.duration,160);assert.equal(EXIT_OPTIONS.easing,'ease-in');
 assert.equal(ENTER_OPTIONS.duration,520);assert.equal(ENTER_OPTIONS.easing,'cubic-bezier(.2,.8,.2,1)');
 assert.equal(exitFrames('0 50%')[1].transform,'translateX(-12px) scale(.975)');
 assert.deepEqual(enterFrames('0 50%').map(x=>x.offset),[0,.55,1]);
 assert.equal(enterFrames('0 50%')[0].clipPath,'inset(9% 76% 9% 0 round 15px)');
 assert.equal(anchor({top:150,height:40},{top:70,height:200},1200),'0 50%');
 assert.equal(anchor({top:150,height:40},{top:70,height:200},390),'50% 0%');
});
