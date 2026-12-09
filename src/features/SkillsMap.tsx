import {useState} from 'react';
import {SkillSphere} from './SkillSphere.tsx';
import {groupSkills} from '../domain/skillsMap.ts';
import {normalized} from '../domain/review.ts';
import './skillsMap.css';
export function SkillsMap({skills}:{skills:string[]}){
 const [query,Q]=useState(''),[active,A]=useState('');const groups=groupSkills(skills),total=groups.reduce((n,g)=>n+g.skills.length,0);
 const visible=groups.filter(g=>!active||g.id===active).map(g=>({...g,shown:g.skills.filter(s=>!query.trim()||normalized(s+' '+g.title).includes(normalized(query)))})).filter(g=>g.shown.length);
 return <div className="skill-map"><div className="skill-overview"><div><small>MAPA DE COMPETÊNCIAS</small><h3>Capacidade técnica e visão de negócio</h3><p>Competências declaradas, organizadas por aplicação profissional.</p></div><div className="skill-numbers"><div><strong>{total}</strong><small>Competências</small></div><div><strong>{groups.length}</strong><small>Áreas</small></div></div></div><div className="skill-controls no-print"><input aria-label="Pesquisar competências" placeholder="Pesquisar competências" value={query} onChange={e=>Q(e.target.value)}/><div className="skill-filters"><button className={!active?'primary':''} aria-pressed={!active} onClick={()=>A('')}>Todas as áreas</button>{groups.map(g=><button key={g.id} className={active===g.id?'primary':''} aria-pressed={active===g.id} onClick={()=>A(active===g.id?'':g.id)}>{g.title}</button>)}</div></div><div className="skill-grid">{visible.map(g=><article className="skill-card" key={g.id}><div className="skill-heading"><h3>{g.title}</h3><span>{g.shown.length}</span></div><p>{g.description}</p><div className="skill-tags">{g.shown.map(s=><span key={s}>{s}</span>)}</div></article>)}</div>{!visible.length&&<p>Nenhuma competência encontrada.</p>}<small className="muted">Agrupamento por afinidade de aplicação; não representa nível de proficiência nem certificação.</small><SkillSphere skills={skills}/></div>
}
