import { ArrowLeft, ArrowRight, Pencil, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ProjectContentTabs, type ContentView } from '../../app/AppLibraryTabs';
import { ProjectHeading } from '../../app/AppPageHeader';
import { Brand } from '../../components/Brand';
import { Modal } from '../../components/Modal';
import PageLoadError from '../../components/PageLoadError';
import { Spinner } from '../../components/Spinner';
import { t, useLanguage } from '../../i18n/i18n';
import '../../styles/styles.css';
import PufuImagePreview, { PufuCredit } from '../pufu/PufuImagePreview';
import { QuestionTextField } from '../questions/QuestionForm';
import { QuestionCardContent } from '../questions/Questions';
import { ArticleCard } from '../stocks/ArticleCard';
import { meetingQuestions, meetingStocks, type MeetingQuestion } from './project';
import './sample.css';

const SampleScoreEditor = lazy(() =>
  import('./SampleScoreEditor').catch(() => ({ default: PageLoadError })),
);

function EditQuestion({
  question,
  onClose,
  onApply,
}: {
  question: MeetingQuestion;
  onClose: () => void;
  onApply: (text: string) => void;
}) {
  const [text, setText] = useState(question.text);
  return (
    <Modal title={t('sample.edit_question')} onClose={onClose}>
      <form
        autoComplete="off"
        spellCheck={false}
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) onApply(text.trim());
        }}
      >
        <p className="form-intro">{t('sample.unsaved')}</p>
        <QuestionTextField text={text} onChange={setText} />
        <div className="form-actions">
          <button type="submit" className="button primary" disabled={!text.trim()}>
            {t('sample.apply_question')}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function SampleProject({ googleConfigured }: { googleConfigured: boolean }) {
  useLanguage();
  const [questions, setQuestions] = useState(meetingQuestions);
  const [stocks, setStocks] = useState(meetingStocks);
  const [view, setView] = useState<ContentView>('questions');
  const [selected, setSelected] = useState<MeetingQuestion['topic']>();
  const [editor, setEditor] = useState<'question' | 'pufu'>();
  const [stock, setStock] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const active = questions.find((item) => item.topic === selected);
  const openedStock = stocks.find((item) => item.id === stock);
  const projectName = t('sample.project');
  const openTopic = view === 'pufus' ? selected : undefined;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [view, openTopic]);
  function navigate(next: ContentView) {
    setView(next);
    setSelected(undefined);
    setStock(undefined);
    setEditor(undefined);
  }
  function reset() {
    setQuestions(meetingQuestions());
    setStocks(meetingStocks());
    navigate('questions');
  }
  function openPlan(question: MeetingQuestion) {
    setSelected(question.topic);
    setView('pufus');
    setEditor(undefined);
  }
  function editQuestion(question: MeetingQuestion) {
    setSelected(question.topic);
    setEditor('question');
  }
  function update(question: MeetingQuestion) {
    setQuestions(questions.map((item) => (item.topic === question.topic ? question : item)));
    openPlan(question);
  }
  return (
    <div className="app-shell sidebar-collapsed sample-project">
      <main className="workspace">
        <div className="topbar">
          <Brand />
          <a href="#" className="text-link">
            <ArrowLeft size={16} aria-hidden="true" />
            {t('sample.exit')}
          </a>
        </div>
        <div className="page-body">
          <div className="demo-banner">
            <span>{t('sample.notice')}</span>
            <button className="text-link" onClick={reset}>
              <RotateCcw size={16} aria-hidden="true" />
              {t('sample.reset')}
            </button>
          </div>
          <header className="page-header">
            <div>
              <h1 className="section-heading" tabIndex={-1} ref={heading}>
                <span className="section-heading-text">
                  <ProjectHeading name={projectName} view={view} />
                </span>
              </h1>
              <p>{t(`sample.${view}_hint`)}</p>
            </div>
          </header>
          <div
            className="detail-tabs library-tabs project-tabs"
            aria-label={t('ui.app.project_views')}
          >
            <ProjectContentTabs view={view} navigate={navigate} />
          </div>
          {view === 'stocks' && (
            <div className="article-grid">
              {stocks.map((item) => (
                <ArticleCard
                  key={item.id}
                  stock={item}
                  onOpen={() => setStock(item.id)}
                  favoriteBusy={false}
                  onFavorite={() =>
                    setStocks(
                      stocks.map((entry) =>
                        entry.id === item.id
                          ? { ...entry, is_favorite: entry.is_favorite ? 0 : 1 }
                          : entry,
                      ),
                    )
                  }
                />
              ))}
            </div>
          )}
          {openedStock && (
            <Modal title={openedStock.title} onClose={() => setStock(undefined)}>
              <p>{openedStock.summary?.overview}</p>
              <div className="form-actions">
                <button className="button primary" onClick={() => navigate('questions')}>
                  {t('sample.see_questions')}
                </button>
              </div>
            </Modal>
          )}
          {view === 'questions' && (
            <section
              className="questions-page"
              aria-label={t('ui.questions.project_questions_insights')}
            >
              <div className="question-grid">
                {questions.map((item) => (
                  <article className="question-card question-detail-card" key={item.topic}>
                    <QuestionCardContent
                      question={{
                        text: item.text,
                        source: 'user',
                        has_pufu: 1,
                        project_name: projectName,
                        status: 'ready',
                        article_status: 'ready',
                        error: null,
                      }}
                      onProject={() => navigate('stocks')}
                      onOpen={() => editQuestion(item)}
                    />
                    <div className="question-card-footer">
                      <button onClick={() => editQuestion(item)}>
                        <Pencil size={15} aria-hidden="true" />
                        {t('sample.edit_question')}
                      </button>
                      <button onClick={() => openPlan(item)}>
                        {t('sample.open_pufu')}
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          {view === 'pufus' && !active && (
            <div className="pufu-list">
              {questions.map((item) => (
                <button key={item.topic} className="pufu-list-item" onClick={() => openPlan(item)}>
                  <span>
                    <strong>{item.score.gainingGoal.text}</strong>
                    <small>
                      {t('ui.pufus.question_or_insight')}
                      {item.text}
                    </small>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          {view === 'pufus' && active && (
            <section className="pufu-page" aria-label={t('ui.pufu_page.edit_pufu')}>
              <div className="pufu-context">
                <button className="text-link" onClick={() => editQuestion(active)}>
                  <Pencil size={16} aria-hidden="true" />
                  {active.text}
                </button>
                <div className="pufu-context-task">
                  <span className="question-origin pufu-context-label">
                    {t('ui.pufu_page.task_gaining_goal')}
                  </span>
                  <p>{active.score.gainingGoal.text}</p>
                </div>
              </div>
              <PufuImagePreview score={active.score} phase={1} onEdit={() => setEditor('pufu')} />
              <PufuCredit />
            </section>
          )}
          {editor === 'question' && active && (
            <EditQuestion
              question={active}
              onClose={() => setEditor(undefined)}
              onApply={(text) => update({ ...active, text })}
            />
          )}
          {editor === 'pufu' && active && (
            <Suspense fallback={<Spinner />}>
              <SampleScoreEditor
                score={active.score}
                onClose={() => setEditor(undefined)}
                onApply={(score) => update({ ...active, score })}
              />
            </Suspense>
          )}
          {googleConfigured && (
            <a className="button primary sample-login" href="/api/auth/google">
              {t('sample.start')}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}
        </div>
      </main>
    </div>
  );
}
