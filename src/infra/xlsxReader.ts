import JSZip from 'jszip';
type Cell=string|number|boolean;
type Row={number:number;cells:Map<number,Cell>};
const REL_NS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const elements=(node:Document|Element,name:string)=>Array.from(node.getElementsByTagNameNS('*',name));
function xml(text:string,label:string){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw Error('XML inválido: '+label);
 return doc;
}
function targetPath(base:string,target:string){
 const path=target.startsWith('/')?target.slice(1):base.slice(0,base.lastIndexOf('/')+1)+target;
 const parts:string[]=[];for(const part of path.split('/')){if(part==='..'){if(!parts.length)throw Error('Caminho inválido no Excel');parts.pop()}else if(part&&part!=='.')parts.push(part)}
 return parts.join('/');
}
function column(ref:string){const m=ref.match(/^([A-Z]+)\d+$/);return m?[...m[1]].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0):0}
function textRuns(node:Element){return elements(node,'t').map(t=>t.textContent||'').join('')}
/** Read only cell data from requested sheets. No evaluation of formulas or external links. */
export async function readWorkbook(file:File){
 if(file.size>20*1024*1024)throw Error('Planilha maior que 20 MB.');
 const zip=await JSZip.loadAsync(await file.arrayBuffer());
 async function read(path:string,optional=false){const entry=zip.file(path);if(!entry){if(optional)return null;throw Error('Parte ausente no Excel: '+path)}
 const text=await entry.async('string');if(text.length>30_000_000)throw Error('Parte XML muito grande.');return xml(text,path)}
 const root=await read('_rels/.rels');
 const workbookRel=elements(root!,'Relationship').find(r=>r.getAttribute('Type')?.endsWith('/officeDocument'));
 if(!workbookRel||workbookRel.getAttribute('TargetMode')==='External')throw Error('Arquivo não é uma pasta de trabalho XLSX.');
 const path=targetPath('',workbookRel.getAttribute('Target')||'');
 const book=await read(path);
 const relPath=path.slice(0,path.lastIndexOf('/')+1)+'_rels/'+path.slice(path.lastIndexOf('/')+1)+'.rels';
 const rels=elements((await read(relPath))!,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External');
 const sharedRel=rels.find(r=>r.getAttribute('Type')?.endsWith('/sharedStrings'));
 const strings=sharedRel?elements((await read(targetPath(path,sharedRel.getAttribute('Target')||'')))!,'si').map(textRuns):[];
 const date1904=elements(book!,'workbookPr').some(p=>['1','true'].includes(p.getAttribute('date1904')||''));
 async function sheet(name:string):Promise<Row[]|null>{
  const tab=elements(book!,'sheet').find(s=>s.getAttribute('name')===name);
  if(!tab)return null;
  const id=tab.getAttributeNS(REL_NS,'id')||Array.from(tab.attributes).find(a=>a.localName==='id')?.value;
  const relation=rels.find(r=>r.getAttribute('Id')===id&&r.getAttribute('Type')?.endsWith('/worksheet'));
  if(!relation)throw Error('Referência da aba '+name+' inválida.');
  const doc=await read(targetPath(path,relation.getAttribute('Target')||''));
  const data=elements(doc!,'sheetData')[0];if(!data)return [];
  return elements(data,'row').map((r,index)=>{
   const cells=new Map<number,Cell>();for(const c of elements(r,'c')){
    const col=column(c.getAttribute('r')||'');if(!col)continue;
    const type=c.getAttribute('t')||'n',value=elements(c,'v')[0]?.textContent||'';
    if(type==='inlineStr')cells.set(col,textRuns(c));
    else if(type==='s'&&value!==''){const v=strings[Number(value)];if(v===undefined)throw Error('Texto compartilhado inválido.');cells.set(col,v)}
    else if(type==='b')cells.set(col,value==='1');
    else if(type==='n'&&value!==''){const n=Number(value);if(Number.isFinite(n))cells.set(col,n)}
    else if(type!=='e')cells.set(col,value);
   }
   return {number:Number(r.getAttribute('r')||index+1),cells};
  });
 }
 return {sheet,date1904};
}
