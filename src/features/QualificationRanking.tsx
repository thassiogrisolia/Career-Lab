import type {State} from '../domain/types.ts';
import {qualificationRanking} from '../domain/qualificationRanking.ts';
export function QualificationRanking({state}:{state:State}){
 const groups=qualificationRanking(state);
 return <details className="panel no-print qualification-audit"><summary>Critérios de prioridade das capacitações (consulta privada)</summary>
 <p className="muted">Ordem editorial das áreas e pontuação heurística dos cursos: aderência 40, aplicação 25, evidência documental 15, atualidade/validade 10 e carga horária 10. Não representa nota de recrutadores, proficiência ou autenticidade independente. Sem dados, não atribuímos evidência.</p>
 {groups.map(g=><details key={g.name} className="qualification-audit-group"><summary>{g.name} · prioridade {g.priority}/100 · {g.entries.length} cursos</summary>
 <div className="qualification-table-wrap"><table><thead><tr><th>Curso</th><th>Total / 100</th><th>Aderência / 40</th><th>Aplicação / 25</th><th>Evidência / 15</th><th>Atualidade / 10</th><th>Carga / 10</th></tr></thead><tbody>{g.entries.map(({course:c,score:s})=><tr key={c.id}><td>{c.title}</td><td><strong>{s.total}</strong></td><td>{s.alignment}</td><td>{s.application}</td><td>{s.evidence}</td><td>{s.currency}</td><td>{s.depth}</td></tr>)}</tbody></table></div></details>)}</details>
}
