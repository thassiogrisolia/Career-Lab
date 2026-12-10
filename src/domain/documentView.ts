export type QuarterTurn=0|90|180|270;
export type TextDirection={str:string;transform:number[];dir?:string};
export function quarterTurn(value:number):QuarterTurn{return ((Math.round(value/90)*90%360+360)%360) as QuarterTurn}
export function isQuarterTurn(value:unknown):value is QuarterTurn{return value===0||value===90||value===180||value===270}
// Determine reading direction relative to the PDF's declared rotation. No assumptions from page aspect ratio.
export function readingRotation(items:TextDirection[],viewportTransform:number[],base:number){
 const weights=[0,0,0,0];let count=0;
 for(const item of items){
  const s=item.str.trim();if(!s||item.dir==='ttb'||item.dir==='rtl'||!/[A-Za-zÀ-ÿ]/.test(s))continue;
  const [a,b]=item.transform,[u,v,w,x]=viewportTransform;
  const dx=u*a+w*b,dy=v*a+x*b;if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.001)continue;
  const angle=Math.atan2(dy,dx)*180/Math.PI,nearest=Math.round(angle/90);
  if(Math.abs(angle-nearest*90)>12)continue;
  const n=Math.min(80,s.length);weights[quarterTurn(nearest*90)/90]+=n;count+=n;
 }
 const max=Math.max(...weights),index=weights.indexOf(max),reliable=count>=24&&max/count>=.75;
 return {rotation:reliable?quarterTurn(base-index*90):quarterTurn(base),reliable};
}
export function fitPage(width:number,height:number,availableWidth:number,availableHeight:number,mode:'page'|'width',zoom:number,dpr:number){
 const fit=Math.min(availableWidth/width,mode==='page'?availableHeight/height:Infinity);
 const scale=Math.max(.001,fit*Math.max(.5,Math.min(5,zoom)));
 const cssWidth=width*scale,cssHeight=height*scale;
 const pixels=Math.min(2.5,Math.max(1,dpr),Math.sqrt(12000000/(cssWidth*cssHeight)),8192/Math.max(cssWidth,cssHeight));
 return {cssWidth,cssHeight,scale,renderScale:scale*pixels,pixelWidth:Math.max(1,Math.floor(cssWidth*pixels)),pixelHeight:Math.max(1,Math.floor(cssHeight*pixels))};
}
