import {useEffect,useRef,useState} from 'react';
import type {Certificate} from '../domain/types.ts';
import type {Vault} from '../infra/vault.ts';
import {pdfjs} from '../infra/documents.ts';
import {download} from '../infra/exports.ts';
import {LinkOut} from './common.tsx';
import {fitPage,isQuarterTurn,quarterTurn,readingRotation,type QuarterTurn} from '../domain/documentView.ts';
import './documentViewer.css';
type Doc=Pick<Certificate,'id'|'name'|'mime'|'path'>&{validationUrl?:string};
type PDF=Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
type Orientation={rotation:QuarterTurn;reliable:boolean};
export function Viewer({doc,vault,close,saved={},saveOrientation,busy=false}:{doc:Doc;vault:Vault;close:()=>void;saved?:Record<string,number>;saveOrientation?:(page:number,rotation:QuarterTurn)=>Promise<void>;busy?:boolean}){
 const [bytes,B]=useState<Uint8Array|null>(null),[error,E]=useState(''),[pdf,P]=useState<PDF|null>(null),[image,I]=useState<HTMLImageElement|null>(null),[page,N]=useState(1),[zoom,Z]=useState(1),[mode,Mode]=useState<'page'|'width'>('page'),[full,Full]=useState(false),[auto,A]=useState<Record<string,Orientation>>({}),[manual,M]=useState<Record<string,QuarterTurn>>({}),[size,Size]=useState({w:0,h:0}),[ready,Ready]=useState(false),[notice,Notice]=useState(''),[saving,Saving]=useState(false);
 const stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const key=String(page),savedAngle=saved[key],automatic=auto[key],angle=manual[key]??(isQuarterTurn(savedAngle)?savedAngle:automatic?.rotation);
 useEffect(()=>{let live=true;let object='';let loading:ReturnType<typeof pdfjs.getDocument>|undefined;vault.document(doc.path,doc.id).then(async b=>{
  if(!live)return;B(b);
  if(doc.mime==='application/pdf'){loading=pdfjs.getDocument({data:b.slice(),isEvalSupported:false});const p=await loading.promise;if(live)P(p)}
  else{object=URL.createObjectURL(new Blob([new Uint8Array(b).buffer],{type:doc.mime}));const img=new Image();img.src=object;await img.decode();if(live){I(img);A({'1':{rotation:0,reliable:false}})}}
 }).catch(e=>{if(live)E(String(e))});return()=>{live=false;if(object)URL.revokeObjectURL(object);void loading?.destroy().catch(()=>{})}},[doc.id,vault]);
 useEffect(()=>{const el=stage.current;if(!el)return;const measure=()=>{const style=getComputedStyle(el);const w=el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),h=el.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);Size(s=>s.w===w&&s.h===h?s:{w,h})};const obs=new ResizeObserver(measure);obs.observe(el);measure();return()=>obs.disconnect()},[]);
 useEffect(()=>{if(!pdf||automatic)return;let live=true;pdf.getPage(page).then(async p=>{const base=quarterTurn(p.rotate);let o:Orientation={rotation:base,reliable:false};try{const t=await p.getTextContent();const items=t.items.filter((item):item is Extract<typeof item,{str:string}>=>'str'in item);o=readingRotation(items,p.getViewport({scale:1,rotation:base}).transform,base)}catch{/* scanned pages or unavailable text: honor the PDF rotation */}if(live)A(a=>({...a,[key]:o}))}).catch(e=>{if(live)E(String(e))});return()=>{live=false}},[pdf,page,automatic,key]);
 useEffect(()=>{if(angle===undefined||!size.w||!size.h||(!pdf&&!image))return;let live=true;let task:ReturnType<Awaited<ReturnType<PDF['getPage']>>['render']>|undefined;Ready(false);
  const run=async()=>{const buffer=document.createElement('canvas'),ctx=buffer.getContext('2d');if(!ctx)throw Error('Visualização indisponível');let dims:ReturnType<typeof fitPage>;
   if(pdf){const p=await pdf.getPage(page);if(!live)return;const v=p.getViewport({scale:1,rotation:angle});dims=fitPage(v.width,v.height,size.w,size.h,mode,zoom,window.devicePixelRatio||1);const view=p.getViewport({scale:dims.renderScale,rotation:angle});buffer.width=dims.pixelWidth;buffer.height=dims.pixelHeight;task=p.render({canvasContext:ctx,viewport:view});await task.promise}
   else if(image){const swap=angle===90||angle===270,w=image.naturalWidth,h=image.naturalHeight;dims=fitPage(swap?h:w,swap?w:h,size.w,size.h,mode,zoom,window.devicePixelRatio||1);buffer.width=dims.pixelWidth;buffer.height=dims.pixelHeight;ctx.translate(buffer.width/2,buffer.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(image,-(swap?buffer.height:buffer.width)/2,-(swap?buffer.width:buffer.height)/2,swap?buffer.height:buffer.width,swap?buffer.width:buffer.height)}
   else return;
   if(!live||!canvas.current)return;const c=canvas.current;c.width=buffer.width;c.height=buffer.height;c.style.width=dims.cssWidth+'px';c.style.height=dims.cssHeight+'px';c.getContext('2d')?.drawImage(buffer,0,0);Ready(true);
  };void run().catch(e=>{if(live&&e?.name!=='RenderingCancelledException')E(String(e))});return()=>{live=false;task?.cancel()}
 },[pdf,image,page,angle,mode,zoom,size.w,size.h]);
 useEffect(()=>{const el=stage.current;if(el){el.scrollTop=0;el.scrollLeft=0}},[page,angle,mode]);
 function turn(delta:number){if(angle===undefined)return;M(a=>({...a,[key]:quarterTurn(angle+delta)}));Notice('');}
 function go(n:number){N(n);Z(1);Notice('');}
 async function persist(){if(!saveOrientation||angle===undefined||saving)return;Saving(true);Notice('');try{await saveOrientation(page,angle);Notice('Orientação desta página salva no cofre.')}catch(e){Notice(e instanceof Error?e.message:String(e))}finally{Saving(false)}}
 const landscape=angle!==undefined&&(pdf?undefined:image?((angle%180===0?image.naturalWidth:image.naturalHeight)>(angle%180===0?image.naturalHeight:image.naturalWidth)):undefined);
 return <div className={'overlay viewer responsive-viewer'+(full?' viewer-full':'')} role="dialog" aria-modal="true" aria-label="Visualizador de certificado"><section className="dialog wide"><div className="section-head"><h2>{doc.name}</h2><button onClick={close}>Fechar</button></div>
 <div className="viewer-tools"><div className="viewer-control-group"><button aria-pressed={mode==='page'&&zoom===1} onClick={()=>{Mode('page');Z(1)}}>Ajustar à tela</button><button aria-pressed={mode==='width'&&zoom===1} onClick={()=>{Mode('width');Z(1)}}>Largura</button><button aria-label="Diminuir zoom" onClick={()=>Z(z=>Math.max(.5,z/1.25))}>−</button><span className="viewer-zoom">{Math.round(zoom*100)}%</span><button aria-label="Aumentar zoom" onClick={()=>Z(z=>Math.min(5,z*1.25))}>+</button></div>
 <div className="viewer-control-group"><button disabled={angle===undefined} onClick={()=>turn(-90)} aria-label="Girar para esquerda">↶</button><button disabled={angle===undefined} onClick={()=>turn(90)} aria-label="Girar para direita">↷</button>{saveOrientation&&<button disabled={angle===undefined||saving||busy||manual[key]===undefined||savedAngle===angle} onClick={()=>void persist()}>Salvar orientação</button>}<button onClick={()=>Full(!full)}>{full?'Sair da tela cheia':'Tela cheia'}</button></div>
 {pdf&&<div className="viewer-control-group"><button disabled={page===1} onClick={()=>go(page-1)}>Anterior</button><span>Página {page}/{pdf.numPages}</span><button disabled={page===pdf.numPages} onClick={()=>go(page+1)}>Próxima</button></div>}
 <div className="viewer-control-group"><button disabled={!bytes} onClick={()=>bytes&&download(new Blob([new Uint8Array(bytes).buffer],{type:doc.mime}),doc.name)}>Original</button>{doc.validationUrl&&<LinkOut url={doc.validationUrl} label="Validar"/>}</div></div>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="viewer-orientation" aria-live="polite">{notice||(!bytes?'Descriptografando e conferindo SHA-256…':isQuarterTurn(savedAngle)&&manual[key]===undefined?'Orientação salva no cofre.':manual[key]!==undefined?'Orientação ajustada manualmente.':automatic?.reliable?'Orientação de leitura detectada automaticamente.':automatic?'Orientação original preservada. Se estiver de lado, gire e salve.':'Conferindo orientação…')}{landscape===true?' · Paisagem':''}</div>
 <div ref={stage} className="document viewer-stage" aria-label="Área de leitura" data-fit={mode} data-zoom={zoom}><canvas ref={canvas} aria-label={'Certificado — página '+page} style={{visibility:ready?'visible':'hidden'}}/></div>
 </section></div>
}
