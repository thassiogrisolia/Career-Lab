import {useProfileText} from './profileLanguage.tsx';
import type {Employment} from '../domain/types.ts';
import {careerPromotions,periodLabel} from '../domain/trajectory.ts';
export function CareerProgression({employment:e}:{employment:Employment}){
 const t=useProfileText();const promotions=careerPromotions(e);
 return <>{promotions.map((p,i)=><div className="career-promotion" key={i}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l7-7 4 4 7-9M15 5h6v6"/></svg><span><span>{t('Promoção profissional')}</span>{p.date?' · '+t(periodLabel(p.date)):''}: {t(p.from)} → {t(p.to)}</span></div>)}
 {(e.progression||[]).map((stage,i)=><div className="career-stage" key={i}><small>{t(periodLabel(stage.start))} — {t(periodLabel(stage.end))}</small><strong>{t(stage.role)}</strong><p>{t(stage.description)}</p></div>)}</>
}
