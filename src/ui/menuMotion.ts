
/** Matrix Lab V1.0.12 navigation motion, ported without changing timings. */
export const MOBILE_MOTION_QUERY='(max-width:760px), (max-width:1000px) and (hover:none) and (pointer:coarse)';
export const REDUCED_MOTION_QUERY='(prefers-reduced-motion: reduce)';
export const EXIT_OPTIONS:KeyframeAnimationOptions={duration:160,easing:'ease-in',fill:'forwards'};
export const ENTER_OPTIONS:KeyframeAnimationOptions={duration:520,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'};
export function exitFrames(origin:string):Keyframe[]{
 return [{opacity:1,transform:'none',transformOrigin:origin,filter:'blur(0px)'},{opacity:0,transform:'translateX(-12px) scale(.975)',transformOrigin:origin,filter:'blur(2px)'}];
}
export function enterFrames(origin:string):Keyframe[]{
 return [
  {opacity:.16,transform:'translateX(-28px) scale(.91)',transformOrigin:origin,clipPath:'inset(9% 76% 9% 0 round 15px)',filter:'blur(3px)',offset:0},
  {opacity:.88,transform:'translateX(-6px) scale(.98)',transformOrigin:origin,clipPath:'inset(1% 12% 1% 0 round 15px)',filter:'blur(.5px)',offset:.55},
  {opacity:1,transform:'none',transformOrigin:origin,clipPath:'inset(0% 0% 0% 0 round 15px)',filter:'blur(0px)',offset:1}
 ];
}
export function anchor(button:DOMRect,view:DOMRect,width:number){
 return width<=760?'50% 0%':'0 '+Math.max(0,Math.min(100,(button.top+button.height/2-view.top)/Math.max(1,view.height)*100))+'%';
}
