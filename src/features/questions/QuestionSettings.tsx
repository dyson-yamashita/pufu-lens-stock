import { useTrial } from '../trial/context';
import { LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Project, QuestionDetail } from '../../../shared/domain';
import { applicationError, t, useLanguage } from '../../i18n/i18n';
import RelationPicker, { type RelationOption } from '../relations/RelationPicker';
export type QuestionSettingsInput = {
  note: string;
  project_id?: string;
  stock_ids?: string[];
  generation?: number;
};

export default function QuestionSettings({
  question,
  projects,
  disabled,
  onSave,
}: {
  question: QuestionDetail;
  projects: Pick<Project, 'id' | 'name'>[];
  disabled: boolean;
  onSave: (input: QuestionSettingsInput) => Promise<void>;
}) {
  useLanguage();
  const trial = useTrial();
  const [noteDraft, setNote] = useState<{ text: string; generation?: number }>();
  const [projectDraft, setProjectId] = useState<string>();
  const [stocksDraft, setStocks] = useState<RelationOption[]>();
  const stocks =
    stocksDraft ??
    (question.stocks
      ? question.stocks.map((stock) => ({ id: stock.id, label: stock.title }))
      : question.stock_id
        ? [
            {
              id: question.stock_id,
              label: question.article_title ?? t('ui.public_projects.related_stocks'),
            },
          ]
        : []);
  const note = noteDraft?.text ?? question.note;
  const projectId = projectDraft ?? question.project_id;
  const missingProject =
    projectId !== question.project_id && !projects.some((project) => project.id === projectId);
  const savedStockCount = question.stocks?.length ?? (question.stock_id ? 1 : 0);
  const projectLocked =
    savedStockCount > 0 ||
    (stocks.length > 0 && !missingProject) ||
    (question.source === 'ai' && Boolean(question.stock_id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || disabled || missingProject) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await onSave(
        question.is_reflection
          ? { note, generation: noteDraft?.generation ?? question.reflection_generation }
          : { note, project_id: projectId, stock_ids: stocks.map((stock) => stock.id) },
      );
      setNote(undefined);
      setProjectId(undefined);
      setStocks(undefined);
      setSaved(true);
    } catch (e) {
      setError(applicationError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="question-settings" onSubmit={save}>
      <label htmlFor="question-note">{t('ui.app.note_2')}</label>
      <p className="field-hint" id="question-note-help">
        {t('ui.question_settings.leave_a_note_about_why_it_caught_your_attention')}
      </p>
      <textarea
        id="question-note"
        aria-describedby="question-note-help"
        value={note}
        onInput={(event) => {
          const text = event.currentTarget.value;
          trial?.metrics.editStarted();
          setNote((draft) => ({
            text,
            generation: draft?.generation ?? question.reflection_generation,
          }));
          setSaved(false);
        }}
        rows={5}
        maxLength={2000}
        disabled={busy || disabled}
        placeholder={t('ui.question_settings.what_you_noticed_or_want_to_try_next')}
      />
      {!question.is_reflection && (
        <>
          <label htmlFor="question-project">{t('ui.app.destination_project')}</label>
          <select
            id="question-project"
            value={projectId}
            disabled={busy || disabled || projectLocked}
            aria-describedby={projectLocked ? 'question-project-help' : undefined}
            onChange={(event) => {
              if (missingProject) setStocks([]);
              setProjectId(event.target.value);
              setSaved(false);
            }}
          >
            {missingProject && (
              <option disabled value={projectId}>
                {t('ui.app.select_a_project')}
              </option>
            )}
            {!projects.some((project) => project.id === question.project_id) && (
              <option value={question.project_id}>{question.project_name}</option>
            )}
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          {projectLocked && (
            <p className="field-hint" id="question-project-help">
              {question.source === 'ai' && question.stock_id
                ? t('ui.question_settings.ai_generated_questions_belong_to_the_same_project_as')
                : t(
                    'ui.question_settings.the_destination_matches_the_related_stocks_change_it_from',
                  )}
            </p>
          )}
          <RelationPicker
            key={projectId}
            kind="stocks"
            projectId={missingProject ? '' : projectId}
            value={stocks}
            disabled={busy || disabled}
            onChange={(value) => {
              setStocks(value);
              trial?.metrics.editStarted();
              setSaved(false);
            }}
          />
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="field-hint" role="status">
          {trial
            ? t('trial.applied')
            : t(
                question.is_reflection
                  ? 'ui.question_settings.note_saved'
                  : 'ui.question_settings.note_destination_and_relations_saved',
              )}
        </p>
      )}
      <div className="form-actions">
        <button className="button primary" disabled={busy || disabled || missingProject}>
          {busy && <LoaderCircle className="spin" size={18} aria-hidden="true" />}
          {trial ? t('trial.apply') : busy ? t('ui.app.saving') : t('ui.app.save_changes')}
        </button>
      </div>
    </form>
  );
}
