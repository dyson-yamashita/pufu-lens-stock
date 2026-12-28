import type { CommentTarget, EntityComment } from '../../../shared/comments';
import type { Project, QuestionDetail, Stock } from '../../../shared/domain';
import {
  pufuEditorVersion,
  type Pufu,
  type PufuListItem,
  type PufuScore,
} from '../../../shared/pufu';
import { createTrialMetrics } from './metrics';
import type { Route } from '../../app/navigation';
import { t } from '../../i18n/i18n';

function node(uuid: string, text = '') {
  return { uuid, text, comment: { color: 'blue' as const, text: '' } };
}
type Topic = 'time' | 'anonymous';

export function meetingScore(topic: Topic): PufuScore {
  return {
    gainingGoal: node('goal', t('home.goal_text')),
    winCondition: node('win', t('trial.win')),
    purposes: [
      {
        ...node('purpose', t(`home.${topic}.purpose`)),
        measures: [{ ...node('action', t(`home.${topic}.action`)), color: 'white' }],
      },
    ],
    elements: {
      people: node('people', t('trial.people')),
      money: node('money'),
      time: node('time', t('trial.time')),
      quality: node('quality'),
      businessScheme: node('business'),
      environment: node('environment'),
      rival: node('rival'),
      foreignEnemy: node('external'),
    },
  };
}

function find<T extends { id: string }>(rows: T[], id: string) {
  const found = rows.find((item) => item.id === id);
  if (!found) throw new Error(t('ui.api.the_operation_failed'));
  return found;
}
function page<T>(rows: T[], params: URLSearchParams) {
  const limit = Number(params.get('limit') ?? 24);
  const start = (Number(params.get('page') ?? 1) - 1) * limit;
  return rows.slice(start, start + limit);
}
function matches(
  params: URLSearchParams,
  source: string,
  favorite: number,
  ...fields: (string | null | undefined)[]
) {
  const filter = params.get('source');
  const text = params.get('q')?.toLowerCase();
  return (
    (!filter || filter === 'all' || filter === source) &&
    (!params.has('favorite') || favorite === 1) &&
    (!text || fields.some((field) => field?.toLowerCase().includes(text)))
  );
}

// The editor may add transient measure IDs or reorder object keys on open.
function scoreContent(score: PufuScore) {
  return JSON.stringify(score, (key, value) => {
    if (key === 'id') return undefined;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, value[k]]),
    );
  });
}

// One instance per anonymous App mount. Keep only plain data, never a session or an API client.
export function createTrialData(metrics = createTrialMetrics()) {
  function update<T extends object>(row: T, patch: Partial<NoInfer<T>>) {
    const changed = (Object.keys(patch) as (keyof T)[]).some(
      (key) => JSON.stringify(row[key]) !== JSON.stringify(patch[key]),
    );
    Object.assign(row, patch);
    if (changed) metrics.applied();
    return row;
  }
  const created_at = new Date().toISOString();
  const topics = ['time', 'anonymous'] as const;
  const project: Project = {
    id: 'meeting',
    name: t('trial.project'),
    description: t('home.stock_body'),
    count: 2,
    ready_count: 2,
    question_count: 2,
    user_question_count: 2,
    pufu_count: 2,
    show_in_all_lists: true,
    include_in_user_memory: false,
    auto_generate_questions: false,
    reflection_period: 'monthly',
    created_at,
  };
  const common = {
    project_id: project.id,
    project_name: project.name,
    created_at,
    status: 'ready' as const,
    is_favorite: 0 as const,
    error: null,
    model: null,
  };
  const stocks: Stock[] = (['memo', 'summary'] as const).map((key) => ({
    ...common,
    id: key,
    article_id: key,
    title: t(`trial.${key}`),
    source_type: 'text',
    source_url: '',
    domain: '',
    note: '',
    summary: { overview: t(`home.${key}_text`), topics: [], keyPoints: [] },
  }));
  function makeQuestion(id: string, text: string, stock_ids: string[]): QuestionDetail {
    return {
      ...common,
      id,
      text,
      stock_ids,
      stock_id: stock_ids[0] ?? null,
      source: 'user',
      note: '',
      has_pufu: 0,
      article_title: null,
      article_status: 'ready',
      domain: null,
      updated_at: created_at,
    };
  }
  const questions = topics.map((key, i) =>
    makeQuestion(key, t(`home.${key}.question`), [stocks[1 - i].id]),
  );
  let latestQuestionId: string | undefined;
  const plans: Pufu[] = topics.map((key, i) => {
    const score = meetingScore(key);
    const task = score.gainingGoal.text;
    return {
      ...common,
      id: key,
      title: t(`trial.${key}_plan`),
      task,
      score,
      editor_version: pufuEditorVersion,
      generation: 1,
      revision: 1,
      current_phase: 1,
      updated_at: created_at,
      stock_ids: questions[i].stock_ids,
      question_id: key,
      question_ids: [key],
      phases: [{ number: 1, score, created_at, updated_at: created_at }],
      context: {
        project,
        task,
        question: null,
        stock: null,
        userMemory: null,
        projectMemory: null,
      },
    };
  });
  const comments: EntityComment[] = [];

  const links = (ids: string[] = []) =>
    stocks.filter((s) => ids.includes(s.id)).map(({ id, title }) => ({ id, title }));
  function questionRow(q: QuestionDetail): QuestionDetail {
    const related = links(q.stock_ids);
    return {
      ...q,
      stock_id: related[0]?.id ?? null,
      stocks: related,
      article_title: related[0]?.title ?? null,
      has_pufu: plans.some((p) => p.question_ids?.includes(q.id)) ? 1 : 0,
    };
  }
  function matchingQuestions(params: URLSearchParams) {
    return questions
      .map(questionRow)
      .filter((q) => matches(params, q.source, q.is_favorite, q.text, q.note, q.article_title));
  }
  function planRow(plan: Pufu): Pufu & PufuListItem {
    const related = questions
      .filter((q) => plan.question_ids?.includes(q.id))
      .map(({ id, text, source }) => ({ id, text: text ?? '', source }));
    return {
      ...plan,
      project_name: project.name,
      question_id: related[0]?.id ?? null,
      question_text: related[0]?.text ?? null,
      questions: related,
      stocks: links(plan.stock_ids),
      context: { ...plan.context, question: related[0] ?? null },
    };
  }
  return {
    metrics,
    emptyDraft: () => meetingScore('time'),
    route(route: Route): Route {
      const { view, projectId, detailId } = route;
      if (
        ['stocks', 'questions', 'pufus'].includes(view) &&
        (!projectId || projectId === project.id)
      )
        return route;
      if (view === 'stock' && stocks.some((s) => s.id === detailId)) return route;
      if (view === 'question' && questions.some((q) => q.id === detailId)) return route;
      if (view === 'pufu' && plans.some((p) => p.id === detailId)) return route;
      return { view: 'questions', projectId: project.id };
    },
    projects() {
      return {
        projects: [
          { ...project, question_count: questions.length, user_question_count: questions.length },
        ],
      };
    },
    stocks(params: URLSearchParams) {
      const rows = stocks.filter((s) =>
        matches(params, 'user', s.is_favorite, s.title, s.summary?.overview, s.note),
      );
      return { stocks: page(rows, params).map((s) => ({ ...s })), total: rows.length };
    },
    stock(id: string) {
      return { stock: { ...find(stocks, id) } };
    },
    updateStock(id: string, patch: Partial<Pick<Stock, 'title' | 'note' | 'is_favorite'>>) {
      return { ...update(find(stocks, id), patch) };
    },
    stockQuestions(id: string) {
      return { questions: questions.filter((q) => q.stock_ids?.includes(id)).map(questionRow) };
    },
    questions(params: URLSearchParams) {
      const rows = matchingQuestions(params);
      return { questions: page(rows, params), total: rows.length };
    },
    questionCounts(search: string) {
      const rows = matchingQuestions(new URLSearchParams({ q: search }));
      return {
        all: rows.length,
        ai: rows.filter((row) => row.source === 'ai').length,
        user: rows.filter((row) => row.source === 'user').length,
        favorites: rows.filter((row) => row.is_favorite).length,
      };
    },
    isLatestQuestion: (id: string) => id === latestQuestionId,
    question(id: string) {
      return {
        question: questionRow(find(questions, id)),
        pufus: plans.filter((p) => p.question_ids?.includes(id)).map(planRow),
      };
    },
    addQuestion(text: string, stockIds: string[]) {
      const question = makeQuestion(`question-${questions.length + 1}`, text, stockIds);
      latestQuestionId = question.id;
      questions.unshift(question);
      metrics.applied();
      return { question: questionRow(question) };
    },
    updateQuestion(
      id: string,
      patch: Partial<Pick<QuestionDetail, 'text' | 'note' | 'is_favorite' | 'stock_ids'>>,
    ) {
      return questionRow(update(find(questions, id), patch));
    },
    pufus(favoritesOnly: boolean) {
      const rows = plans.filter((p) => !favoritesOnly || p.is_favorite).map(planRow);
      return { pufus: rows, total: rows.length };
    },
    pufu(id: string) {
      return { pufu: planRow(find(plans, id)) };
    },
    updatePufu(
      id: string,
      patch: Partial<Pick<Pufu, 'title' | 'is_favorite' | 'question_ids' | 'stock_ids'>>,
    ) {
      return planRow(update(find(plans, id), patch));
    },
    applyPhase(id: string, number: number, score: PufuScore, append: boolean) {
      const plan = find(plans, id);
      const updated_at = new Date().toISOString();
      const changed = append || scoreContent(plan.phases[number - 1].score) !== scoreContent(score);
      const saved = { ...plan.phases[number - 1], score, updated_at };
      plan.phases = plan.phases.map((p) => (p.number === number ? saved : p));
      if (append)
        plan.phases.push({ ...saved, number: ++plan.current_phase, created_at: updated_at });
      plan.score = plan.phases.at(-1)!.score;
      plan.task = plan.score.gainingGoal.text;
      plan.first_phase_task = plan.phases[0].score.gainingGoal.text;
      plan.updated_at = updated_at;
      if (changed) metrics.applied();
      return { revision: ++plan.revision, current_phase: plan.current_phase, updated_at };
    },
    comments(target: CommentTarget) {
      return {
        comments: comments.filter(
          (c) =>
            c.target_type === target.target_type &&
            c.target_id === target.target_id &&
            c.phase === target.phase,
        ),
        has_more: false,
      };
    },
    addComment(target: CommentTarget, body: string) {
      const comment: EntityComment = {
        ...target,
        body,
        id: String(comments.length + 1),
        author_id: 'trial',
        author_kind: 'user',
        author_name: t('ui.app.user'),
        created_at: new Date().toISOString(),
      };
      comments.push(comment);
      metrics.applied();
      return { comment };
    },
  };
}
