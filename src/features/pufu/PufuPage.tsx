import { useTrial } from '../trial/context';
import { ArrowLeft, LoaderCircle, RefreshCw } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Pufu, PufuGenerationProgress, PufuPhase } from '../../../shared/pufu';
import DeleteAction from '../../components/DeleteAction';
import { applicationError, t, useLanguage } from '../../i18n/i18n';
import { api, ApiError, send } from '../../lib/api';
import PufuEditorLoadError, { clearPufuEditorLoadRetry } from './PufuEditorLoadError';
import PufuFavoriteButton from './PufuFavoriteButton';
import PufuRelations from './PufuRelations';
import PufuTitle from './PufuTitle';

const stepNumbers = {
  extract: 1,
  arrange: 2,
  integrate: 3,
  review: 4,
  repair: 5,
  review_repaired: 6,
} satisfies Record<PufuGenerationProgress['stage'], number>;

const PufuEditor = lazy(async () => {
  try {
    const editor = await import('./PufuEditor');
    clearPufuEditorLoadRetry();
    return editor;
  } catch {
    return { default: PufuEditorLoadError };
  }
});
export default function PufuPage({
  id,
  initialPhase,
  onQuestion,
  backLabel = t('ui.app.back_to_pufu_list'),
  onBack,
  onDeleted,
  onGuard,
}: {
  id: string;
  initialPhase?: number;
  onQuestion: (id: string) => void;
  backLabel?: string;
  onBack: () => void;
  onDeleted: () => void;
  onGuard: (guard: (() => boolean) | null) => void;
}) {
  useLanguage();
  const trial = useTrial();
  const [pufu, setPufu] = useState<Pufu>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [titleBusy, setTitleBusy] = useState(false);
  const [editorBlocked, setEditorBlocked] = useState(false);
  const [relationsBusy, setRelationsBusy] = useState(false);
  const [editorVersion, setEditorVersion] = useState(0);
  const progress = pufu?.status === 'generating' ? pufu.generation_progress : null;
  const step = progress ? stepNumbers[progress.stage] : 0;
  const standardSteps = step <= stepNumbers.review;
  const total = standardSteps ? stepNumbers.review : stepNumbers.review_repaired;
  const completedSteps = progress?.status === 'done' ? step : step - 1;
  const questions =
    pufu?.questions ??
    (pufu?.question_id
      ? [
          {
            id: pufu.question_id,
            text: pufu.context.question?.text ?? t('ui.public_projects.related_questions_insights'),
          },
        ]
      : []);
  const favoriteVersion = useRef(0);
  const updateRevision = useCallback(
    (revision: number, saved?: PufuPhase, currentPhase?: number) => {
      setPufu((current) => {
        if (!current) return current;
        if (!saved || currentPhase === undefined) return { ...current, revision };
        return {
          ...current,
          revision,
          current_phase: currentPhase,
          first_phase_task:
            saved.number === 1 ? saved.score.gainingGoal.text : current.first_phase_task,
          task:
            saved.number === current.current_phase || saved.number === currentPhase
              ? saved.score.gainingGoal.text
              : current.task,
        };
      });
    },
    [],
  );
  useEffect(() => {
    const controller = new AbortController();
    let complete = false,
      inFlight = false,
      processing = false;
    const load = async () => {
      if (complete || inFlight) return;
      inFlight = true;
      const version = favoriteVersion.current;
      try {
        const result = trial
          ? trial.pufu(id)
          : await api<{
              pufu: Pufu;
            }>(`/api/v1/pufus/${encodeURIComponent(id)}`, {
              signal: controller.signal,
            });
        if (!controller.signal.aborted) {
          complete = result.pufu.status === 'ready' || result.pufu.status === 'failed';
          processing = !complete;
          setPufu((current) =>
            current?.id === result.pufu.id && version !== favoriteVersion.current
              ? { ...result.pufu, is_favorite: current.is_favorite, title: current.title }
              : result.pufu,
          );
          setError('');
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setError(applicationError((e as Error).message));
          // 生成中の一時的な通信障害では、次のポーリングで状態を取り直す。
          complete = !processing || (e instanceof ApiError && e.status >= 400 && e.status < 500);
        }
      } finally {
        inFlight = false;
      }
    };
    void load();
    if (trial) return () => controller.abort();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 2500);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [id, retry]);
  return (
    <section className="pufu-page" aria-label={t('ui.pufu_page.edit_pufu')}>
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" />
        {backLabel}
      </button>
      <header className="page-header">
        <div>
          <h1>{t('ui.app.pufu')}</h1>
          <p>
            {trial
              ? t('trial.pufu_hint')
              : t('ui.pufu_page.from_a_question_or_insight_to_an_actionable_plan')}
          </p>
        </div>
        {pufu && (
          <PufuFavoriteButton
            key={pufu.id}
            pufu={pufu}
            onError={setError}
            onBusyChange={(value) => {
              setFavoriteBusy(value);
              favoriteVersion.current += 1;
            }}
            onSaved={(saved) => {
              setPufu((current) =>
                current?.id === saved.id ? { ...current, is_favorite: saved.is_favorite } : current,
              );
            }}
          />
        )}
      </header>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {pufu && (
        <div className="pufu-context">
          <PufuTitle
            key={pufu.id}
            pufu={pufu}
            onBusyChange={(value) => {
              setTitleBusy(value);
              favoriteVersion.current += 1;
            }}
            onSaved={(saved) => {
              setPufu((current) =>
                current?.id === saved.id ? { ...current, title: saved.title } : current,
              );
            }}
          />
          <div className="pufu-context-task">
            <span className="question-origin pufu-context-label">
              {t('ui.pufu_page.task_gaining_goal')}
            </span>
            <p>{pufu.task}</p>
          </div>
          <span className="field-hint">{pufu.context.project.name}</span>
          {(pufu.stocks ?? (pufu.context.stock ? [pufu.context.stock] : [])).length > 0 && (
            <details className="pufu-related pufu-related-stocks">
              <summary>{t('ui.public_projects.related_stocks')}</summary>
              <ul>
                {(pufu.stocks ?? [pufu.context.stock!]).map((stock) => (
                  <li key={stock.id}>{stock.title}</li>
                ))}
              </ul>
            </details>
          )}
          {questions.length > 0 && (
            <details
              className="pufu-related pufu-related-questions"
              open={trial ? true : undefined}
            >
              <summary>{t('ui.public_projects.related_questions_insights')}</summary>
              <ul className="pufu-context-questions">
                {questions.map((question) => (
                  <li key={question.id}>
                    <button className="text-link" onClick={() => onQuestion(question.id)}>
                      {question.text}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {pufu && (
        <PufuRelations
          pufu={pufu}
          blocked={editorBlocked || pufu.status === 'queued' || pufu.status === 'generating'}
          onBusy={setRelationsBusy}
          onSaved={(saved) => {
            setPufu((current) =>
              current?.id === saved.id
                ? { ...saved, is_favorite: current.is_favorite, title: current.title }
                : saved,
            );
            setEditorVersion((value) => value + 1);
          }}
        />
      )}
      {pufu?.status === 'ready' && pufu.score ? (
        <Suspense
          fallback={
            <p className="content-loading">
              <LoaderCircle className="spin" size={20} aria-hidden="true" />
              {t('ui.pufu_page.loading_editor')}
            </p>
          }
        >
          <div inert={relationsBusy} aria-busy={relationsBusy}>
            <PufuEditor
              key={`${id}-${editorVersion}`}
              pufu={pufu}
              initialPhase={initialPhase}
              onGuard={onGuard}
              onEditingStateChange={setEditorBlocked}
              onSaved={updateRevision}
            />
          </div>
        </Suspense>
      ) : pufu?.status === 'failed' ? (
        <div className="empty-state">
          <h2>{t('ui.pufu_page.could_not_generate_pufu')}</h2>
          <p>{applicationError(pufu.error)}</p>
          <button
            className="button secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError('');
              try {
                await send(`/api/v1/pufus/${encodeURIComponent(id)}/retry`);
                setPufu((current) => current && { ...current, status: 'queued', error: null });
                setRetry((value) => value + 1);
              } catch (e) {
                setError(applicationError((e as Error).message));
              } finally {
                setBusy(false);
              }
            }}
          >
            <RefreshCw size={17} className={busy ? 'spin' : ''} aria-hidden="true" />
            {t('ui.pufu_page.retry')}
          </button>
        </div>
      ) : (
        !error && (
          <div className="empty-state" role="status">
            <LoaderCircle className="spin" size={25} aria-hidden="true" />
            <h2>
              {pufu?.status === 'queued'
                ? t('ui.pufus.queued')
                : pufu
                  ? t('ui.pufu_page.generating_pufu')
                  : t('ui.pufu_page.loading_pufu')}
            </h2>
            {progress && step && (
              <>
                <p>
                  <strong>{t(`ui.pufu_progress.stage.${progress.stage}`)}</strong>
                </p>
                <p>
                  {t(
                    standardSteps
                      ? 'ui.pufu_progress.standard_step'
                      : 'ui.pufu_progress.extended_step',
                    { step, total },
                  )}
                </p>
                <div className="pufu-progress-steps" aria-hidden="true">
                  {Array.from({ length: total }, (_, index) => (
                    <span
                      key={index}
                      data-state={
                        index < completedSteps ? 'complete' : index < step ? 'current' : 'pending'
                      }
                    />
                  ))}
                </div>
                {progress.status === 'failed' ? (
                  <p>{t('ui.pufu_progress.attempt_failed', { attempt: progress.attempt })}</p>
                ) : progress.status === 'done' ? (
                  <p>{t('ui.pufu_progress.step_done')}</p>
                ) : progress.attempt > 1 ? (
                  <p>{t('ui.pufu_progress.retrying', { attempt: progress.attempt })}</p>
                ) : null}
              </>
            )}
            {pufu?.status === 'queued' && <p>{t('ui.pufu_progress.waiting')}</p>}
            <p>
              {pufu
                ? t('ui.pufu_progress.continues_in_background')
                : t('ui.pufu_page.retrieving_saved_content')}
            </p>
          </div>
        )
      )}
      {!trial && pufu && (
        <DeleteAction
          label={t('ui.pufu_page.delete_pufu')}
          title={t('ui.pufu_page.delete_this_pufu')}
          disabled={deleting || busy || favoriteBusy || titleBusy || editorBlocked || relationsBusy}
          onDelete={async () => {
            setDeleting(true);
            try {
              await api(`/api/v1/pufus/${encodeURIComponent(id)}`, { method: 'DELETE' });
              onDeleted();
            } finally {
              setDeleting(false);
            }
          }}
        >
          <p className="delete-target">{pufu.task}</p>
          <p>
            {t('ui.question_page.project')}
            {pufu.context.project.name}
          </p>
          <p>{t('ui.pufu_page.delete_description')}</p>
        </DeleteAction>
      )}
    </section>
  );
}
