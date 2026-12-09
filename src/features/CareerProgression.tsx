import type {Employment} from '../domain/types.ts';
import {careerPromotions,periodLabel} from '../domain/trajectory.ts';
export function CareerProgression({employment:e}:{employment:Employment}){
 const promotions=careerPromotions(e);
 return <>{promotions.map((p,i)=><div className="career-promotion" key={i}><div className="promotion-heading"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l7-7 4 4 7-9M15 5h6v6"/></svg><div><strong>Promoção profissional</strong>{p.date&&<small>{periodLabel(p.date)}</small>}</div></div><div className="promotion-roles"><span>{p.from}</span><span aria-hidden="true" className="promotion-arrow">→</span><strong>{p.to}</strong></div><p>Progressão de carreira no mesmo vínculo profissional.</p></div>)}
 {(e.progression||[]).map((stage,i)=><div className="career-stage" key={i}><small>{periodLabel(stage.start)} — {periodLabel(stage.end)}</small><strong>{stage.role}</strong><p>{stage.description}</p></div>)}</>
}
