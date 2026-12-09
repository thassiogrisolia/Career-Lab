import type {Employment} from '../domain/types.ts';
import {careerPromotions,periodLabel} from '../domain/trajectory.ts';
export function CareerProgression({employment:e}:{employment:Employment}){
 const promotions=careerPromotions(e);
 return <>{promotions.map((p,i)=><div className="career-promotion" key={i}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l7-7 4 4 7-9M15 5h6v6"/></svg><span><span>Promoção profissional</span>{p.date?' · '+periodLabel(p.date):''}: {p.from} → {p.to}</span></div>)}
 {(e.progression||[]).map((stage,i)=><div className="career-stage" key={i}><small>{periodLabel(stage.start)} — {periodLabel(stage.end)}</small><strong>{stage.role}</strong><p>{stage.description}</p></div>)}</>
}
