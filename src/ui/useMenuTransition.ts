import {useLayoutEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {MOBILE_MOTION_QUERY,REDUCED_MOTION_QUERY,EXIT_OPTIONS,ENTER_OPTIONS,exitFrames,enterFrames,anchor} from './menuMotion.ts';
import './menuMotion.css';

/** Navigation only. The domain, storage and screen modules remain independent. */
export function useMenuTransition<T extends string>(initial:T,enabled:boolean){
 const [active,setActive]=useState<T>(initial),[selected,setSelected]=useState<T>(initial);
 const activeRef=useRef(initial),requested=useRef(initial),revision=useRef(0);
 const animation=useRef<Animation|null>(null);
 const navRef=useRef<HTMLElement>(null),viewRef=useRef<HTMLDivElement>(null),indicatorRef=useRef<HTMLDivElement>(null);
 function stop(){
  animation.current?.cancel();animation.current=null;
  viewRef.current?.removeAttribute('data-transition');
 }
 function buttonFor(t:T){return Array.from(navRef.current?.querySelectorAll<HTMLButtonElement>('button[data-menu]')||[]).find(b=>b.dataset.menu===t);}
 function position(){
  const b=buttonFor(requested.current),i=indicatorRef.current;
  if(!b||!i)return;
  i.style.setProperty('--nav-x',b.offsetLeft+'px');i.style.setProperty('--nav-y',b.offsetTop+'px');
  i.style.width=b.offsetWidth+'px';i.style.height=b.offsetHeight+'px';
 }
 function origin(t:T){
  const b=buttonFor(t),v=viewRef.current;
  return b&&v?anchor(b.getBoundingClientRect(),v.getBoundingClientRect(),innerWidth):'0 50%';
 }
 function noMotion(){return matchMedia(MOBILE_MOTION_QUERY).matches||matchMedia(REDUCED_MOTION_QUERY).matches;}
 function render(t:T,immediate=false){
  activeRef.current=t;
  if(immediate)flushSync(()=>setActive(t));else setActive(t);
  window.scrollTo(0,0);
 }
 function navigate(next:T){
  if(next===requested.current)return;
  requested.current=next;setSelected(next);
  const serial=++revision.current;
  stop();position();
  if(next===activeRef.current)return;
  const view=viewRef.current;
  if(!view||noMotion()||typeof view.animate!=='function'){render(next);return;}
  view.dataset.transition='leaving';
  const leaving=view.animate(exitFrames(origin(next)),EXIT_OPTIONS);
  animation.current=leaving;
  void leaving.finished.then(()=>{
   if(serial!==revision.current)return;
   stop();render(next,true);
   const target=viewRef.current;
   if(!target||noMotion())return;
   target.dataset.transition='entering';
   const entering=target.animate(enterFrames(origin(next)),ENTER_OPTIONS);
   animation.current=entering;
   void entering.finished.then(()=>{if(serial===revision.current)stop();},()=>{});
  },()=>{});
 }
 useLayoutEffect(()=>{
  if(!enabled)return;
  const nav=navRef.current;
  requested.current=activeRef.current;setSelected(activeRef.current);position();
  const frame=requestAnimationFrame(()=>nav?.classList.add('nav-ready'));
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(position);
  if(nav){observer?.observe(nav);nav.querySelectorAll('button[data-menu]').forEach(b=>observer?.observe(b));}
  const motion=matchMedia(REDUCED_MOTION_QUERY),mobile=matchMedia(MOBILE_MOTION_QUERY);
  const onMotionChange=()=>{
   if((motion.matches||mobile.matches)&&animation.current){
    ++revision.current;stop();
    if(activeRef.current!==requested.current)render(requested.current);
   }
   position();
  };
  motion.addEventListener('change',onMotionChange);mobile.addEventListener('change',onMotionChange);
  return()=>{
   ++revision.current;stop();cancelAnimationFrame(frame);observer?.disconnect();
   nav?.classList.remove('nav-ready');
   motion.removeEventListener('change',onMotionChange);mobile.removeEventListener('change',onMotionChange);
  };
 },[enabled]);
 useLayoutEffect(()=>{if(enabled)position();},[enabled,selected]);
 return {active,selected,navigate,navRef,viewRef,indicatorRef};
}
