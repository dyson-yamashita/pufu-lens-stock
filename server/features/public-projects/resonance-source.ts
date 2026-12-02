import type { ShareTarget } from '../../../shared/resonance-tags';
import {
  publicProjectWhere,
  publicPufuWhere,
  publicQuestionWhere,
  publicStockJoins,
  publicStockSummary,
} from './public-sources';

function jsonText(column: string, path: string, length: number) {
  return `CASE WHEN json_type(${column},'${path}')='text'
    THEN substr(json_extract(${column},'${path}'),1,${length}) END`;
}

const stockSummary = `CASE WHEN json_valid(${publicStockSummary}) THEN ${publicStockSummary} END`;
const phaseScore = 'COALESCE(ph.score_json,CASE WHEN ?3=pf.current_phase THEN pf.score_json END)';
const score = `CASE WHEN json_valid(${phaseScore}) THEN ${phaseScore} END`;

const targets = {
  project: { from: 'projects p', where: '1', content: "json('{}')" },
  stock: {
    from: publicStockJoins,
    where: 's.id=?2',
    content: `json_object('title',substr(COALESCE(s.title,a.title),1,240),
      'overview',${jsonText(stockSummary, '$.overview', 1800)},
      'keyPoints',json((SELECT json_group_array(point) FROM (
        SELECT substr(value,1,240) AS point FROM json_each(${stockSummary},'$.keyPoints')
        WHERE type='text' ORDER BY key LIMIT 4
      ))))`,
  },
  question: {
    from: 'projects p JOIN questions q ON q.project_id=p.id AND q.id=?2',
    where: publicQuestionWhere,
    content: "json_object('text',substr(q.text,1,500))",
  },
  pufu: {
    from: `projects p JOIN pufu_scores pf ON pf.project_id=p.id AND pf.id=?2
      LEFT JOIN pufu_phases ph ON ph.pufu_id=pf.id AND ph.number=?3
      JOIN questions linked ON linked.id=(
        SELECT q.id FROM pufu_questions pq JOIN questions q ON q.id=pq.question_id
        WHERE pq.pufu_id=pf.id AND q.project_id=p.id AND ${publicQuestionWhere}
        ORDER BY q.id LIMIT 1
      )`,
    where: `${publicPufuWhere} AND ?3<=pf.current_phase AND json_valid(${phaseScore})`,
    content: `json_object('title',substr(pf.title,1,200),'task',substr(pf.task,1,500),
      'question',substr(linked.text,1,500),
      'goal',${jsonText(score, '$.gainingGoal.text', 400)},
      'success',${jsonText(score, '$.winCondition.text', 400)},
      'purposes',json((SELECT json_group_array(purpose) FROM (
        SELECT ${jsonText("CASE WHEN type='object' THEN value END", '$.text', 240)} AS purpose
        FROM json_each(${score},'$.purposes') ORDER BY key LIMIT 4
      ))))`,
  },
};

// Every use reads the same bounded public fields. No private descriptions, notes, memory,
// unpublished stock bodies, or pufu generation inputs are loaded, even for the project owner.
export function resonanceSource(kind: ShareTarget['kind']) {
  const target = targets[kind];
  return `WITH visible_source AS (
    SELECT p.id AS project_id, p.user_id AS owner_id, json_object(
      'kind',?4,
      'project',json_object('name',substr(p.name,1,200),'description',substr(p.public_description,1,1000),
        'questions',json((SELECT json_group_array(text) FROM (
          SELECT substr(q.text,1,320) AS text FROM questions q
          WHERE q.project_id=p.id AND q.text IS NOT NULL AND ${publicQuestionWhere}
          ORDER BY q.created_at DESC,q.id DESC LIMIT 5
        )))),
      'target',${target.content}
    ) AS input FROM ${target.from}
    WHERE ${publicProjectWhere} AND ${target.where}
  )`;
}
