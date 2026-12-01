// These predicates are shared by the public endpoints, footprint analysis and sharing.
export const publicProjectWhere = 'p.public_id=?1 AND p.is_public=1';
export const publicStockJoins =
  'stocks s JOIN projects p ON p.id=s.project_id JOIN articles a ON a.id=s.article_id';
export const publicStockSummary = "CASE WHEN a.status != 'failed' THEN a.summary_json END";
export const publicQuestionWhere = "(q.status='ready' OR (q.source='ai' AND q.text IS NOT NULL))";
export const publicPufuWhere = `pf.user_id=p.user_id AND pf.status='ready'
  AND EXISTS(SELECT 1 FROM pufu_questions pq JOIN questions q ON q.id=pq.question_id
    WHERE pq.pufu_id=pf.id AND ${publicQuestionWhere})
  AND COALESCE((SELECT ph.score_json FROM pufu_phases ph WHERE ph.pufu_id=pf.id AND ph.number=pf.current_phase),pf.score_json) IS NOT NULL`;
