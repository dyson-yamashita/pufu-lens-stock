import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  BookOpen,
  CircleHelp,
  FileText,
  Lightbulb,
  MessagesSquare,
  Network,
  NotebookPen,
  Plug,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { Language } from '../../../shared/locale';
import { manualPath } from '../../../shared/site-paths';
import { translateUi } from '../../i18n/i18n';

type HomeProps = { language: Language; interactive?: boolean; googleConfigured?: boolean };

/** The same example and entry points before and after the app loads. */
export default function HomeSections({
  language,
  googleConfigured,
  interactive = true,
}: HomeProps) {
  const tr = (key: string) => translateUi(language, key);
  return (
    <>
      <section id="what-you-can-do" aria-labelledby="what-you-can-do-heading">
        <div className="journey">
          <h2 className="journey-intro" id="what-you-can-do-heading">
            <ThoughtNetwork />
            <a href="#journey">
              {tr('home.journey')}
              <ArrowDown size={20} aria-hidden="true" />
            </a>
          </h2>
          <QuestionLoop language={language} interactive={interactive} />
        </div>
        <div className="what-you-can-do">
          <div className="home-start-guide">
            <h2>{tr('home.your_turn')}</h2>
            <p>{tr('home.entry_intro')}</p>
            <p>{tr('home.get_started')}</p>
            <a
              className="button primary"
              href={googleConfigured ? '/api/auth/google' : undefined}
              aria-disabled={!googleConfigured}
            >
              {tr('home.start_own')}
            </a>
            <a className="text-link" href="#top">
              <ArrowUp size={18} aria-hidden="true" />
              {tr('home.back')}
            </a>
          </div>
          <aside className="home-integration" aria-labelledby="home-integration-heading">
            <Plug size={24} aria-hidden="true" />
            <div>
              <h3 id="home-integration-heading">{tr('ui.app.step_mcp_title')}</h3>
              <p>{tr('ui.app.step_mcp_body')}</p>
            </div>
            <a className="text-link" href={`${manualPath(language)}#integrations`}>
              {tr('home.view_manual')}
            </a>
          </aside>
        </div>
      </section>
      <section id="use-cases" className="what-you-can-do" aria-labelledby="use-cases-heading">
        <h2 id="use-cases-heading">{tr('ui.app.use_cases')}</h2>
        <div className="use-case-list">
          {(
            [
              ['learning', BookOpen],
              ['business', Lightbulb],
              ['sharing', Users],
            ] as const
          ).map(([useCase, Icon]) => (
            <article className="what-you-can-do-item" key={useCase}>
              <div className="what-you-can-do-heading">
                <Icon className="home-use-case-icon" size={23} aria-hidden="true" />
                <h3>{tr(`ui.app.use_case_${useCase}_title`)}</h3>
              </div>
              <p>{tr(`ui.app.use_case_${useCase}_body`)}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function QuestionLoop({ language, interactive }: HomeProps) {
  const tr = (key: string) => translateUi(language, `home.${key}`);
  const [question, setQuestion] = useState<'time' | 'anonymous'>('time');
  return (
    <div id="journey" className="home-entry-list">
      <article className="journey-scene home-entry">
        <div className="journey-label">
          <Bookmark aria-hidden="true" size={18} />
          {tr('stock_label')}
        </div>
        <h3>{tr('stock_title')}</h3>
        <p>{tr('stock_body')}</p>
        <div className="home-entry-example journey-sources">
          <div>
            <span>
              <NotebookPen aria-hidden="true" size={17} />
              {tr('memo')}
            </span>
            {tr('memo_text')}
          </div>
          <div>
            <span>
              <FileText aria-hidden="true" size={17} />
              {tr('summary')}
            </span>
            {tr('summary_text')}
          </div>
        </div>
        <svg
          className="journey-join"
          viewBox="0 0 400 80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M1 0 C1 55 200 15 200 80 C200 15 399 55 399 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </article>

      <article className="journey-scene home-entry journey-question">
        <div className="journey-dialogue">
          <span>
            <Sparkles aria-hidden="true" size={18} />
            {tr('ai')}
          </span>
          <p>{tr('ai_text')}</p>
          <p>
            <MessagesSquare aria-hidden="true" size={20} />
            {tr('answer')}
          </p>
        </div>
        <div className="journey-label" id="journey-questions">
          <CircleHelp aria-hidden="true" size={18} />
          {tr('question_label')}
        </div>
        <h3 id="question-title">{tr('question_title')}</h3>
        <p id="question-hint">{tr('choose')}</p>
        <fieldset
          className="home-entry-example journey-choices"
          aria-labelledby="question-title"
          aria-describedby={interactive ? 'question-hint' : undefined}
          disabled={!interactive}
        >
          {(['time', 'anonymous'] as const).map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="journey-question"
                checked={question === option}
                onChange={() => setQuestion(option)}
              />
              {tr(`${option}.question`)}
            </label>
          ))}
        </fieldset>
        <svg
          className="journey-branch"
          viewBox="0 0 800 112"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M196 0 C196 64 400 32 400 112"
            transform={question === 'anonymous' ? 'translate(800 0) scale(-1 1)' : undefined}
            pathLength="1"
            strokeDasharray="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </article>

      <article className="journey-scene home-entry journey-pufu">
        <div className="journey-label">
          <Network aria-hidden="true" size={18} />
          {tr('pufu_label')}
        </div>
        <h3>{tr('pufu_title')}</h3>
        <p>{tr('pufu_body')}</p>
        <SampleEditor
          key={language + question}
          language={language}
          branch={question}
          interactive={interactive}
        />
        <dl className="home-entry-example journey-plan" aria-live="polite" aria-atomic="true">
          <div>
            <dt>{tr('goal')}</dt>
            <dd>{tr('goal_text')}</dd>
          </div>
          <div>
            <dt>{tr('purpose')}</dt>
            <dd>{tr(`${question}.purpose`)}</dd>
          </div>
          <div>
            <dt>{tr('action')}</dt>
            <dd>{tr(`${question}.action`)}</dd>
          </div>
        </dl>
      </article>

      <section className="journey-scene journey-reflection">
        <div className="journey-label">
          <RotateCcw aria-hidden="true" size={18} />
          {tr('reflection_label')}
        </div>
        <p className="journey-result">{tr(`${question}.result`)}</p>
        <h3>{tr('reflection_title')}</h3>
        <div className="journey-next">
          <span>
            <CircleHelp aria-hidden="true" size={18} />
            {tr('next')}
          </span>
          <p>{tr(`${question}.next`)}</p>
        </div>
        <a className="text-link" href="#journey-questions">
          <RotateCcw aria-hidden="true" size={16} />
          {tr('again')}
        </a>
      </section>
    </div>
  );
}

function SampleEditor({
  language,
  branch,
  interactive,
}: {
  language: Language;
  interactive?: boolean;
  branch: 'time' | 'anonymous';
}) {
  const tr = (key: string) => translateUi(language, `home.${key}`);
  const sample = { question: tr(`${branch}.question`), action: tr(`${branch}.action`) };
  const [draft, setDraft] = useState(sample);
  const [result, setResult] = useState<typeof sample | null>(null);
  return (
    <fieldset className="journey-editor" disabled={!interactive}>
      <legend>{tr('edit')}</legend>
      <p>{tr('unsaved')}</p>
      {(['question', 'action'] as const).map((field) => (
        <label key={field}>
          {tr(`edit_${field}`)}
          <textarea
            value={draft[field]}
            rows={2}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
          />
        </label>
      ))}
      <div>
        <button type="button" className="button primary" onClick={() => setResult(draft)}>
          {tr('preview')}
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            setDraft(sample);
            setResult(null);
          }}
        >
          {tr('reset')}
        </button>
      </div>
      <div role="status">
        {result && (
          <dl>
            {(['question', 'action'] as const).map((field) => (
              <div key={field}>
                <dt>{tr(`edit_${field}`)}</dt>
                <dd>{result[field]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </fieldset>
  );
}

function ThoughtNetwork() {
  return (
    <svg
      className="journey-network"
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="thought-line">
          <stop stopColor="currentColor" stopOpacity=".1" />
          <stop offset=".53" stopColor="currentColor" />
          <stop offset="1" stopColor="var(--mint)" />
        </linearGradient>
        <g id="thoughts">
          <g stroke="url(#thought-line)" strokeWidth="1.5">
            <path d="M-10 27 C220 2 360 195 720 195" />
            <path d="M-10 200 C125 200 191 77 346 92 S524 195 720 195" />
            <path d="M-10 84 C100 220 260 161 410 134 S568 195 720 195" strokeDasharray="4 6" />
            <path d="M134 0 Q242 211 720 195" opacity=".45" />
          </g>
          <g fill="currentColor">
            <circle cx="140" cy="44" r="6" />
            <circle cx="410" cy="134" r="5" />
            <circle cx="546" cy="174" r="3" />
            <circle cx="118" cy="166" r="4" />
          </g>
          <g fill="var(--mint)">
            <circle cx="346" cy="92" r="7" />
            <circle cx="346" cy="92" r="17" opacity=".14" />
            <circle cx="229" cy="101" r="4" />
          </g>
        </g>
      </defs>
      <use href="#thoughts" />
      <use href="#thoughts" transform="translate(1440 0) scale(-1 1)" />
      <circle cx="720" cy="195" r="22" fill="var(--mint)" opacity=".18" />
      <circle cx="720" cy="195" r="10" fill="var(--mint)" stroke="var(--page)" strokeWidth="4" />
    </svg>
  );
}
