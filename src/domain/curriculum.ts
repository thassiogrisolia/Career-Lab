import {evidencedTechnicalTopics} from './technicalTraining.ts';
import {orderQualificationGroups,rankQualifications} from './qualificationRanking.ts';
import type {State,Course} from './types.ts';import {sortedEmployment,employmentLine,languageLine,uncertifiedTrainings,uncertifiedTrainingLine,trainingSkills} from './trajectory.ts';import {academicSkills,distinctSkills} from './academicPortfolio.ts';import {schoolEducationLines} from './school.ts';
import {counted,courseDuration,courseDate,dateBr,stats,safeLink} from './courses.ts';
export type CVMode='complete'|'executive';
export type CVSection={title:string;lines:string[]};
export const profileFields=[
 ['name','Nome completo'],['title','Título profissional / especialidades'],['company','Empresa atual'],['location','Cidade / região (opcional)'],['contact','Contato profissional (opcional)'],['linkedin','URL do LinkedIn'],['portfolio','URL do portfólio'],['lattes','URL do Lattes'],['about','Sobre — resumo profissional'],['experience','Experiência — cargo, empresa, período e responsabilidades'],['achievements','Resultados e realizações — evidências e métricas reais'],['education','Formação acadêmica / TCC'],['projects','Projetos em destaque — contexto, tecnologias e resultados'],['skills','Competências técnicas e comportamentais'],['languages','Idiomas e nível'],['publications','Publicações, pesquisas e apresentações'],['volunteering','Voluntariado e atividades complementares'],['recommendations','Recomendações profissionais (somente com autorização)']
] as const;
const lines=(v?:string)=>(v||'').split(/\n/).map(x=>x.trim()).filter(Boolean);
export function cvModel(s:State,mode:CVMode){
 const p=s.profile,totals=stats(s),all=s.courses.filter(counted).sort((a,b)=>b.completedOn.localeCompare(a.completedOn)||a.title.localeCompare(b.title,'pt-BR'));
 const selected=new Set(p.featuredCourseIds||[]),featured=all.filter(c=>selected.has(c.id));
 const courses=mode==='complete'?all:featured.length?featured:all.slice(0,8);
 const groups=orderQualificationGroups([...new Set(courses.map(c=>c.category||'A classificar'))].map(name=>({name,courses:rankQualifications(courses.filter(c=>(c.category||'A classificar')===name),s).map(x=>x.course)})));
 const taught=s.courses.filter(c=>c.kind==='Ministrado'&&c.status==='Concluído');
 const links=[['LinkedIn',p.linkedin],['Portfólio',p.portfolio],['Lattes',p.lattes]].map(([label,url])=>({label:label!,url:safeLink(url||'')})).filter(x=>x.url);
 const sections:CVSection[]=[
 {title:'Sobre',lines:lines(p.about)},
 {title:'Áreas de atuação profissional',lines:(p.professionalAreas||[]).map(x=>x.trim()).filter(Boolean)},
 {title:'Experiência profissional',lines:p.employment?.length?sortedEmployment(s).map(employmentLine):lines(p.experience)},
 {title:'Resultados e realizações',lines:lines(p.achievements)},
 {title:'Projetos em destaque',lines:lines(p.projects)},
 {title:'Formação acadêmica',lines:[...lines(p.education),...(s.academicPortfolio?[s.academicPortfolio.degree+' — '+s.academicPortfolio.institution+' — '+s.academicPortfolio.status]:[]),...(mode==='complete'?schoolEducationLines(s):[])]},
 {title:'Treinamentos técnicos não certificados',lines:uncertifiedTrainings(s).map(uncertifiedTrainingLine)},
 {title:'Competências',lines:distinctSkills([...lines(p.skills),...(p.historicalSkills||[]).filter(x=>x.trim()),...trainingSkills(s),...academicSkills(s)])},
 {title:'Temas de capacitação comprovada',lines:evidencedTechnicalTopics(s)},
 {title:'Idiomas',lines:p.languageRecords?.length?p.languageRecords.map(languageLine):lines(p.languages)},
 {title:'Publicações e pesquisas',lines:lines(p.publications)},
 {title:'Voluntariado e atividades complementares',lines:lines(p.volunteering)},
 {title:'Reconhecimentos e vivências',lines:mode==='complete'?(s.recognitions||[]).map(d=>[d.title,d.institution,dateBr(d.date)].filter(Boolean).join(' · ')):[]},
 {title:'Recomendações profissionais',lines:lines(p.recommendations)}
 ].filter(x=>x.lines.length);
 return {name:p.name||'Perfil profissional',headline:p.title,company:p.company,location:p.location||'',contact:p.contact||'',links,sections,totals,all,featured,groups,taught,mode};
}
export function courseLine(c:Course){return [c.title,c.institution,courseDuration(c),courseDate(c)].filter(Boolean).join(' · ')}
export function curriculumChecks(s:State){const p=s.profile;return [
 {label:'Título profissional',done:!!p.title.trim()},
 {label:'Resumo profissional',done:!!p.about.trim()},
 {label:'Experiências e períodos',done:!!p.experience?.trim()||!!p.employment?.length},
 {label:'Resultados comprováveis',done:!!p.achievements?.trim()},
 {label:'Formação acadêmica',done:!!p.education.trim()},
 {label:'Projetos e portfólio',done:!!p.projects.trim()},
 {label:'Competências declaradas',done:!!p.skills?.trim()||!!p.historicalSkills?.some(x=>x.trim())},
 {label:'Certificações em destaque',done:!!p.featuredCourseIds?.some(id=>s.courses.some(c=>c.id===id&&counted(c)))}
 ];}
export function totalsAudit(s:State){
 const cs=s.courses.filter(counted),taught=s.courses.filter(c=>c.kind==='Ministrado'&&c.status==='Concluído'),review=s.courses.filter(c=>c.status==='Pendente de revisão');
 const t=stats(s),categoryCount=t.groups.reduce((n,g)=>n+g.count,0),categoryMinutes=t.groups.reduce((n,g)=>n+g.minutes,0),yearCount=t.years.reduce((n,g)=>n+g.count,0),yearMinutes=t.years.reduce((n,g)=>n+g.minutes,0);
 const ids=new Set<string>(),duplicates=new Set<string>();for(const d of s.docs){if(ids.has(d.id))duplicates.add(d.id);ids.add(d.id)}
 const documents=s.docs.filter(d=>d.path),missing=s.docs.filter(d=>!d.path),orphan=s.docs.filter(d=>!s.courses.some(c=>c.id===d.courseId));
 const keys=new Map<string,number>();for(const c of cs){const k=[c.title.trim().toLocaleLowerCase('pt-BR'),c.institution.trim().toLocaleLowerCase('pt-BR'),c.completedOn,c.minutes].join('|');keys.set(k,(keys.get(k)||0)+1)}
 return {count:cs.length,minutes:cs.reduce((n,c)=>n+c.minutes,0),taughtCount:taught.length,taughtMinutes:taught.reduce((n,c)=>n+c.minutes,0),archived:documents.length,missing:missing.length,review:review.length,duplicateHashes:duplicates.size,possibleDuplicates:[...keys.values()].filter(n=>n>1).length,orphan:orphan.length,categoryOK:categoryCount===t.count&&categoryMinutes===t.minutes,yearOK:yearCount===t.count&&yearMinutes===t.minutes};
}
