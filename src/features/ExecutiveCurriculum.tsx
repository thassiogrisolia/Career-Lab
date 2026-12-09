import type {executiveModel} from '../domain/executive.ts';
export function ExecutiveCurriculum({cv}:{cv:ReturnType<typeof executiveModel>}){
 return <article className="cv cv-executive" aria-label="Currículo executivo"><div className="exec-header"><h1>{cv.name}</h1>{cv.headline&&<p className="exec-headline">{cv.headline}</p>}<p>{[cv.company,cv.location,cv.contact].filter(Boolean).join(' · ')}</p>{cv.links.length>0&&<p className="exec-links">{cv.links.map(l=><a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label}: {l.url}</a>)}</p>}{cv.objective&&<p className="exec-objective"><strong>Área de interesse:</strong> {cv.objective}</p>}</div>
 {cv.sections.map(section=><section className="exec-section" key={section.title}><h2>{section.title}</h2>{section.entries.map((e,i)=><div className="exec-entry" key={i}>{e.title&&<h3>{e.title}</h3>}{e.detail&&<p className="exec-period">{e.detail}</p>}{e.lines.map((line,j)=><p className={e.promotion&&line.startsWith('Promoção profissional')?'exec-promotion':undefined} key={j}>{line}</p>)}</div>)}</section>)}
 </article>
}
