import { useTrial } from '../trial/context';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Folder,
  LoaderCircle,
  RefreshCw,
  Star,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Project, Question } from '../../../shared/domain';
import SearchField from '../../components/SearchField';
import { applicationError, intlLocale, t, useLanguage } from '../../i18n/i18n';
import { api, send } from '../../lib/api';
import { pollWhileVisible } from '../../lib/polling';
import QuestionLabels from './QuestionLabels';

const isPending = (question: Question) =>
  question.status === 'queued' || question.status === 'generating';

function QuestionBody({ question, onOpen }: { question: Question; onOpen?: () => void }) {
  useLanguage();
  return (
    <>
      {question.status === 'ready' && question.text ? (
        <p className="question-text">
          {onOpen ? (
            <button
              className="question-open"
              onClick={onOpen}
              aria-label={t('ui.questions.open_question_or_insight_value', {
                value0: question.text,
              })}
            >
              {question.text}
            </button>
          ) : (
            question.text
          )}
        </p>
      ) : (
        <p className={`question-message ${question.status === 'failed' ? 'question-error' : ''}`}>
          {question.status !== 'failed' && (
            <LoaderCircle className="spin" size={17} aria-hidden="true" />
          )}
          {applicationError(question.error) ||
            (question.article_status !== 'ready'
              ? t('ui.questions.one_question_or_insight_will_be_generated_after_the')
              : t('ui.questions.generating_a_question_or_insight_to_explore_this_article'))}
        </p>
      )}
    </>
  );
}
export function StockQuestion({
  stockId,
  refresh,
  onQuestion,
  onArticleRetry,
}: {
  stockId: string;
  refresh: number;
  onQuestion?: (id: string) => void;
  onArticleRetry: () => void;
}) {
  useLanguage();
  const trial = useTrial();
  const [questions, setQuestions] = useState<Question[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [questionRetry, setQuestionRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const result = trial
          ? trial.stockQuestions(stockId)
          : await api<{
              questions: Question[];
            }>(`/api/v1/stocks/${stockId}/question`, {
              signal: controller.signal,
            });
        if (!controller.signal.aborted) {
          setQuestions(result.questions);
          setError('');
        }
        return result.questions.some(isPending);
      } catch (e) {
        if (!controller.signal.aborted) setError(applicationError((e as Error).message));
      }
    };
    const stop = pollWhileVisible(load);
    return () => {
      controller.abort();
      stop();
    };
  }, [stockId, refresh, questionRetry]);
  return (
    <div className="stock-question-list">
      {questions?.length
        ? questions.map((question) => (
            <section className="stock-question" key={question.id}>
              <div className="question-kicker">
                <CircleHelp size={18} aria-hidden="true" />
                {t('ui.questions.questions_insights_from_this_article')}
                <QuestionLabels question={question} />
              </div>
              <QuestionBody
                question={question}
                onOpen={onQuestion ? () => onQuestion(question.id) : undefined}
              />
              {question.source === 'ai' && question.status === 'failed' && (
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError('');
                    try {
                      const articleFailed = question.article_status === 'failed';
                      await send(
                        `/api/v1/stocks/${stockId}/${articleFailed ? 'retry' : 'question/retry'}`,
                      );
                      if (articleFailed) onArticleRetry();
                      else setQuestionRetry((value) => value + 1);
                    } catch (e) {
                      setError(applicationError((e as Error).message));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <RefreshCw size={16} className={busy ? 'spin' : ''} aria-hidden="true" />
                  {question.article_status === 'failed'
                    ? t('ui.questions.retry_article_retrieval')
                    : t('ui.questions.retry_question_and_insight_generation')}
                </button>
              )}
            </section>
          ))
        : !error && (
            <p className="question-message">
              {questions === undefined && (
                <LoaderCircle className="spin" size={17} aria-hidden="true" />
              )}
              {questions === undefined
                ? t('ui.question_page.loading_questions_insights')
                : t('ui.questions.this_stock_has_no_questions_or_insights')}
            </p>
          )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export default function Questions({
  projects,
  onAdd,
  projectId,
  refresh,
  onScope,
  onOpen,
  onQuestion,
  active = true,
  isMobile = false,
}: {
  projects: Project[];
  onAdd: () => void;
  projectId: string | null;
  refresh: number;
  onScope: (projectId: string | null) => void;
  onOpen: (stockId: string, tab?: 'question' | 'summary') => Promise<void>;
  onQuestion: (id: string) => void;
  active?: boolean;
  isMobile?: boolean;
}) {
  useLanguage();
  const pageSize = isMobile ? 6 : 24;
  const trial = useTrial();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [opening, setOpening] = useState<string | null>(null);
  const [savingFavorites, setSavingFavorites] = useState<string[]>([]);
  const favoriteVersion = useRef(0);
  useEffect(() => setPage(1), [projectId, pageSize]);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({
      q: search,
      source: filter === 'favorites' ? 'all' : filter,
      page: String(page),
      limit: String(pageSize),
      include_reflections: 'true',
    });
    if (filter === 'favorites') params.set('favorite', 'true');
    if (projectId) params.set('project_id', projectId);
    const load = async () => {
      const version = favoriteVersion.current;
      try {
        const result = trial
          ? trial.questions(params)
          : await api<{
              questions: Question[];
              total: number;
            }>(`/api/v1/questions?${params}`, { signal: controller.signal });
        if (!controller.signal.aborted && version === favoriteVersion.current) {
          setQuestions(result.questions);
          setTotal(result.total);
          setError('');
          if (page > Math.max(1, Math.ceil(result.total / pageSize)))
            setPage(Math.max(1, Math.ceil(result.total / pageSize)));
        }
        return result.questions.some(isPending);
      } catch (e) {
        if (!controller.signal.aborted) setError(applicationError((e as Error).message));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const stop = pollWhileVisible(load);
    return () => {
      controller.abort();
      stop();
    };
  }, [projectId, search, filter, page, pageSize, refresh, reload, active]);
  const counts = trial?.questionCounts(search);
  return (
    <section className="questions-page" aria-label={t('ui.questions.project_questions_insights')}>
      <SearchField
        label={t('ui.questions.search_questions_insights')}
        placeholder={t('ui.questions.search_questions_insights_article_titles_and_notes')}
        value={query}
        applied={search}
        onChange={setQuery}
        onSearch={() => {
          setSearch(query.trim());
          setPage(1);
          setReload((value) => value + 1);
        }}
        onClear={() => {
          setQuery('');
          setSearch('');
          setPage(1);
          setReload((value) => value + 1);
        }}
      />
      <div className="filter-row">
        <div className="filters" aria-label={t('ui.questions.question_and_insight_filters')}>
          {(
            [
              ['all', t('ui.app.all')],
              ['ai', 'AI'],
              ['user', t('ui.app.user')],
              ['favorites', t('ui.app.favorites')],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              aria-pressed={filter === value}
              className={filter === value ? 'selected' : ''}
              onClick={() => {
                setFilter((current) => (current === value ? 'all' : value));
                setPage(1);
              }}
            >
              {label}
              {counts && ` ${counts[value]}`}
            </button>
          ))}
        </div>
        <span className="result-count" aria-live={trial ? 'polite' : undefined}>
          {t('count.items', { count: total })}
        </span>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && !questions.length ? (
        <div className="empty-state">
          <LoaderCircle className="spin" size={20} aria-hidden="true" />
          <p>{t('ui.questions.loading_questions_insights')}</p>
        </div>
      ) : !questions.length ? (
        <div className="empty-state">
          <span className="empty-icon">
            <CircleHelp size={28} aria-hidden="true" />
          </span>
          <h2>
            {search || filter !== 'all'
              ? t('ui.questions.no_matching_questions_or_insights')
              : t('ui.questions.take_the_next_step_with_questions_and_insights')}
          </h2>
          <p>
            {search || filter !== 'all'
              ? t('ui.app.try_a_different_search_or_filter')
              : !projects.length
                ? t('first_steps.project_intro')
                : t('first_steps.question_intro')}
          </p>
          {!error && !search && filter === 'all' && (
            <button className="button primary" onClick={onAdd}>
              {projects.length ? t('ui.app.add_question_or_insight') : t('ui.app.create_project')}
            </button>
          )}
        </div>
      ) : (
        <div className="question-grid">
          {questions.map((question) => (
            <article className="question-card question-detail-card" key={question.id}>
              <div className="question-detail-meta">
                <QuestionLabels question={question} />
                {trial && projectId ? (
                  <span>
                    <Folder size={15} aria-hidden="true" />
                    {question.project_name}
                  </span>
                ) : (
                  <button className="question-project" onClick={() => onScope(question.project_id)}>
                    <Folder size={15} aria-hidden="true" />
                    <span>{question.project_name}</span>
                  </button>
                )}
              </div>
              <QuestionBody question={question} onOpen={() => onQuestion(question.id)} />
              {(
                question.stocks ??
                (question.stock_id
                  ? [{ id: question.stock_id, title: question.article_title }]
                  : [])
              ).map((stock) => (
                <div className="question-detail-source" key={stock.id}>
                  <button
                    disabled={opening !== null}
                    onClick={async () => {
                      setOpening(stock.id);
                      try {
                        await onOpen(stock.id, question.is_reflection ? 'summary' : undefined);
                      } catch (e) {
                        setError(applicationError((e as Error).message));
                      } finally {
                        setOpening(null);
                      }
                    }}
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    <span>{stock.title}</span>
                    {opening === stock.id ? (
                      <LoaderCircle className="spin" size={16} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              ))}
              <div className="question-card-footer">
                {trial?.isLatestQuestion(question.id) && (
                  <span className="question-origin question-origin-pufu">
                    {t('trial.new_question')}
                  </span>
                )}
                <time dateTime={question.created_at}>
                  {new Intl.DateTimeFormat(intlLocale(), {
                    dateStyle: 'medium',
                    timeZone: 'Asia/Tokyo',
                  }).format(new Date(question.created_at))}
                </time>
                <div className="question-card-actions">
                  <button
                    type="button"
                    className="question-favorite"
                    aria-label={
                      question.is_favorite
                        ? t('ui.app.remove_from_favorites')
                        : t('ui.app.add_to_favorites')
                    }
                    aria-pressed={Boolean(question.is_favorite)}
                    aria-busy={savingFavorites.includes(question.id)}
                    disabled={savingFavorites.includes(question.id)}
                    onClick={async () => {
                      favoriteVersion.current += 1;
                      setSavingFavorites((ids) => [...ids, question.id]);
                      setError('');
                      try {
                        const result = trial
                          ? trial.updateQuestion(question.id, {
                              is_favorite: question.is_favorite ? 0 : 1,
                            })
                          : await send<Pick<Question, 'id' | 'is_favorite'>>(
                              `/api/v1/questions/${encodeURIComponent(question.id)}/favorite`,
                              { is_favorite: !question.is_favorite },
                              'PATCH',
                            );
                        setQuestions((items) =>
                          items.map((item) =>
                            item.id === result.id
                              ? { ...item, is_favorite: result.is_favorite }
                              : item,
                          ),
                        );
                        setReload((value) => value + 1);
                      } catch (e) {
                        setError(applicationError((e as Error).message));
                      } finally {
                        favoriteVersion.current += 1;
                        setSavingFavorites((ids) => ids.filter((id) => id !== question.id));
                      }
                    }}
                  >
                    {savingFavorites.includes(question.id) ? (
                      <LoaderCircle className="spin" size={20} aria-hidden="true" />
                    ) : (
                      <Star size={20} strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {total > pageSize && (
        <div className="pagination">
          <button
            className="button secondary"
            disabled={page === 1}
            onClick={() => {
              setPage((value) => value - 1);
              if (isMobile) window.scrollTo(0, 0);
            }}
          >
            <ChevronLeft size={17} aria-hidden="true" />
            {t('ui.app.previous')}
          </button>
          <span>
            {page} / {Math.ceil(total / pageSize)}
          </span>
          <button
            className="button secondary"
            disabled={page * pageSize >= total}
            onClick={() => {
              setPage((value) => value + 1);
              if (isMobile) window.scrollTo(0, 0);
            }}
          >
            {t('ui.app.next')}
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
