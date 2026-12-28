import { useTrial } from '../trial/context';
import { CircleHelp, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  userQuestionSchema,
  type Project,
  type Question,
  type QuestionDetail,
} from '../../../shared/domain';
import { applicationError, t, useLanguage } from '../../i18n/i18n';
import { createRequestId, send } from '../../lib/api';
import RelationPicker, { type RelationOption } from '../relations/RelationPicker';
export default function QuestionForm({
  projects,
  projectId,
  initialStock,
  initialQuestion,
  onDone,
}: {
  projects: Pick<Project, 'name' | 'id'>[];
  initialQuestion?: QuestionDetail;
  projectId: string | null;
  initialStock?: RelationOption;
  onDone: (projectId: string) => void;
}) {
  useLanguage();
  const trial = useTrial();
  useEffect(() => {
    trial?.metrics.editStarted();
  }, [trial]);
  const projectFieldId = initialQuestion ? 'edit-question-project' : 'question-project';
  const [selectedId, setProject] = useState(projectId ?? projects[0]?.id ?? '');
  const project = projects.some((item) => item.id === selectedId) ? selectedId : '';
  const [stocks, setStocks] = useState<RelationOption[]>(
    () =>
      initialQuestion?.stocks?.map(({ id, title }) => ({ id, label: title })) ??
      (initialStock ? [initialStock] : []),
  );
  const [text, setText] = useState(initialQuestion?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const key = useRef(createRequestId());
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const result = userQuestionSchema.safeParse({
      project_id: project,
      stock_ids: stocks.map((stock) => stock.id),
      text,
      request_id: key.current,
    });
    if (!result.success) {
      setError(applicationError(result.error.issues[0].message));
      document
        .getElementById(
          result.error.issues[0].path[0] === 'project_id' ? projectFieldId : 'question-text',
        )
        ?.focus();
      return;
    }
    if (trial) {
      const { text, stock_ids = [] } = result.data;
      const question = initialQuestion
        ? trial.updateQuestion(initialQuestion.id, { text, stock_ids })
        : trial.addQuestion(text, stock_ids).question;
      onDone(question.project_id);
      return;
    }
    setBusy(true);
    try {
      const saved = await send<{
        question: Question;
      }>('/api/v1/questions', result.data);
      onDone(saved.question.project_id);
    } catch (e) {
      setError(applicationError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} autoComplete={trial ? 'off' : undefined}>
      <p className="form-intro">
        {trial
          ? t('trial.unsaved')
          : t('ui.question_form.save_your_own_question_or_insight_in_a_project')}
      </p>
      <label htmlFor={projectFieldId}>{t('ui.app.projects')}</label>
      <select
        id={projectFieldId}
        value={project}
        disabled={busy || !projects.length}
        onChange={(event) => {
          setProject(event.target.value);
          setStocks([]);
          key.current = createRequestId();
        }}
      >
        {!project && (
          <option value="">
            {projects.length
              ? t('ui.app.select_a_project')
              : t('ui.question_form.no_projects_available')}
          </option>
        )}
        {projects.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <RelationPicker
        key={project}
        kind="stocks"
        projectId={project}
        value={stocks}
        disabled={busy}
        onChange={(value) => {
          setStocks(value);
          key.current = createRequestId();
        }}
      />
      <QuestionTextField
        text={text}
        busy={busy}
        onChange={(value) => {
          setText(value);
          setError('');
          key.current = createRequestId();
        }}
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button
          className="button primary"
          disabled={busy || !project || (!!initialQuestion && !text.trim())}
        >
          {busy ? (
            <LoaderCircle className="spin" size={17} aria-hidden="true" />
          ) : (
            <CircleHelp size={17} aria-hidden="true" />
          )}
          {initialQuestion
            ? t('trial.apply')
            : busy
              ? t('ui.app.saving')
              : t('ui.app.add_question_or_insight')}
        </button>
      </div>
    </form>
  );
}

function QuestionTextField({
  text,
  busy,
  onChange,
}: {
  text: string;
  busy: boolean;
  onChange: (text: string) => void;
}) {
  return (
    <>
      <label htmlFor="question-text">{t('ui.app.questions_insights')}</label>
      <textarea
        id="question-text"
        value={text}
        disabled={busy}
        required
        rows={4}
        maxLength={500}
        placeholder={t('ui.question_form.something_to_explore_verify_or_reflect_on')}
        aria-describedby="question-text-hint"
        onInput={(event) => onChange(event.currentTarget.value)}
      />
      <p id="question-text-hint" className="profile-hint profile-bio-hint">
        <span>{t('ui.question_form.up_to_500_characters')}</span>
        <span>{text.length} / 500</span>
      </p>
    </>
  );
}

export function QuestionTextEditor({
  initialText,
  busy,
  onSave,
}: {
  initialText: string;
  busy: boolean;
  onSave: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    setError('');
    try {
      await onSave(text.trim());
    } catch (e) {
      setError(applicationError((e as Error).message));
    }
  }
  return (
    <form onSubmit={submit}>
      <QuestionTextField text={text} busy={busy} onChange={setText} />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="button primary" disabled={busy || !text.trim()}>
          {busy ? t('ui.app.saving') : t('ui.app.save_changes')}
        </button>
      </div>
    </form>
  );
}
