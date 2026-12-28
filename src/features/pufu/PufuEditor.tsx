import { useTrial } from '../trial/context';
import { getScoreJson } from '@goto-lab/pufu-editor';
import { Check, Download, LoaderCircle, LockKeyhole, Plus, Save, Triangle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { languages } from '../../../shared/locale';
import { pufuScoreSchema, type Pufu, type PufuPhase, type PufuScore } from '../../../shared/pufu';
import { applicationError, intlLocale, t, useLanguage } from '../../i18n/i18n';
import { send } from '../../lib/api';
import { reportFeedback } from '../feedback/feedback-events';
import { useTheme } from '../settings/theme';
// 開いたままの詳細画面から旧デプロイのダウンロード用JSを要求しないよう、詳細と一緒に読み込む。
import Comments from '../comments/Comments';
import { ShareLink } from '../public-projects/ShareLink';
import { createPufuPng } from './pufu-download';
import PufuImagePreview from './PufuImagePreview';
import PufuJsonImport from './PufuJsonImport';
import PufuModal from './PufuModal';
import ResponsivePufuScore from './ResponsivePufuScore';
const canonical = (json: string) =>
  JSON.stringify(JSON.parse(json), (key, value) => (key === 'id' ? undefined : value));
const memoryDate = (value: string) =>
  new Intl.DateTimeFormat(intlLocale(), {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Tokyo',
  }).format(new Date(value));
export default function PufuEditor({
  pufu,
  initialPhase,
  onGuard,
  onEditingStateChange,
  onSaved,
}: {
  pufu: Pufu;
  initialPhase?: number;
  onGuard: (guard: (() => boolean) | null) => void;
  onEditingStateChange?: (blocked: boolean) => void;
  onSaved?: (revision: number, saved?: PufuPhase, currentPhase?: number) => void;
}) {
  const { language } = useLanguage();
  const trial = useTrial();
  const { theme } = useTheme();
  const [revision, setRevision] = useState(pufu.revision);
  const [phases, setPhases] = useState(pufu.phases);
  // エディターは入力オブジェクトを直接変更するため、保存済みの局面とは参照を分ける。
  const [editor, setEditor] = useState(() =>
    structuredClone(
      pufu.phases.find(({ number }) => number === initialPhase) ?? pufu.phases.at(-1)!,
    ),
  );
  const [importVersion, setImportVersion] = useState(0);
  const editorKey = `${pufu.id}-phase-${editor.number}`;
  const currentPhase = phases.at(-1)!.number;
  const isLatest = editor.number === currentPhase;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dirty, setDirty] = useState(false);
  const [editing, setEditing] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  useEffect(() => {
    onEditingStateChange?.(editing || busy);
    return () => onEditingStateChange?.(false);
  }, [editing, busy, onEditingStateChange]);
  const savedPhase = phases.find((phase) => phase.number === editor.number)!;
  const baseline = useRef(canonical(JSON.stringify(editor.score)));
  const hasChanges = () => {
    if (!editing) return false;
    const json = getScoreJson(editorKey);
    return Boolean(json && canonical(json) !== baseline.current);
  };
  useEffect(() => {
    const changed = () => {
      if (!editing) return false;
      const json = getScoreJson(editorKey);
      return Boolean(json && canonical(json) !== baseline.current);
    };
    onGuard(
      () =>
        !changed() ||
        window.confirm(t('ui.pufu_editor.you_have_unsaved_changes_leave_without_saving')),
    );
    const unload = (event: BeforeUnloadEvent) => {
      if (changed()) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', unload);
    const timer = window.setInterval(() => setDirty(changed()), 700);
    return () => {
      onGuard(null);
      window.removeEventListener('beforeunload', unload);
      window.clearInterval(timer);
    };
  }, [editorKey, onGuard, editing]);
  function openEditor() {
    if (busy) return;
    setEditor(structuredClone(savedPhase));
    baseline.current = canonical(JSON.stringify(savedPhase.score));
    setDirty(false);
    setError('');
    setNotice('');
    setEditing(true);
    trial?.metrics.editStarted();
  }
  function importScore(score: PufuScore) {
    if (hasChanges() && !window.confirm(t('pufu.import_replace_confirm'))) return;
    setEditor((current) => ({ ...current, score }));
    // エディター内部の入力状態もリセットし、取込前の内容が残らないようにする。
    setImportVersion((current) => current + 1);
    setDirty(canonical(JSON.stringify(score)) !== baseline.current);
    setNotice(t('pufu.import_edit_notice'));
    reportFeedback('import', 'success');
  }
  function closeEditor() {
    if (busy) return;
    if (
      hasChanges() &&
      !window.confirm(t('ui.pufu_editor.you_have_unsaved_changes_close_without_saving'))
    )
      return;
    setEditing(false);
    setEditor(structuredClone(savedPhase));
    baseline.current = canonical(JSON.stringify(savedPhase.score));
    setDirty(false);
  }
  function selectPhase(number: number) {
    if (number === editor.number || busy) return;
    if (
      hasChanges() &&
      !window.confirm(t('ui.pufu_editor.you_have_unsaved_changes_switch_phases_without_saving'))
    )
      return;
    const phase = phases.find((phase) => phase.number === number)!;
    baseline.current = canonical(JSON.stringify(phase.score));
    setEditor(structuredClone(phase));
    setDirty(false);
    setError('');
    setNotice('');
  }
  async function save(append = false) {
    if (busy || (append && !isLatest)) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const json = editing ? getScoreJson(editorKey) : JSON.stringify(savedPhase.score);
      if (!json) throw new Error(t('ui.pufu_editor.could_not_read_the_edited_content'));
      const input = pufuScoreSchema.safeParse(JSON.parse(json));
      if (!input.success) {
        if (!trial) reportFeedback('save', 'validation');
        throw new Error(t('ui.pufu_editor.keep_each_text_within_1_200_characters_each_comment'));
      }
      const result = trial
        ? trial.applyPhase(pufu.id, editor.number, input.data, append)
        : await send<{
            revision: number;
            current_phase: number;
            updated_at: string;
          }>(
            `/api/v1/pufus/${encodeURIComponent(pufu.id)}${append ? '/phases' : ''}`,
            { revision, phase: editor.number, score: input.data },
            append ? 'POST' : 'PATCH',
          );
      const saved = { ...editor, score: input.data, updated_at: result.updated_at };
      const next = { ...saved, number: result.current_phase, created_at: result.updated_at };
      setPhases((current) => [
        ...current.map((phase) => (phase.number === editor.number ? saved : phase)),
        ...(append ? [next] : []),
      ]);
      baseline.current = canonical(json);
      setRevision(result.revision);
      onSaved?.(result.revision, saved, result.current_phase);
      setDirty(false);
      if (append) setEditor(structuredClone(next));
      setNotice(
        append
          ? t('ui.pufu_editor.phase_value_added', { value0: result.current_phase })
          : trial
            ? t('trial.applied')
            : t('ui.pufu_editor.pufu_saved'),
      );
    } catch (e) {
      setError(applicationError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }
  async function download(format: 'json' | 'png') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const blob =
        format === 'json'
          ? new Blob([JSON.stringify(savedPhase.score)], { type: 'application/json' })
          : await createPufuPng(savedPhase.score, theme, language);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${pufu.id}-phase-${editor.number}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadOpen(false);
      reportFeedback('download', 'success');
    } catch (e) {
      setError(applicationError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="pufu-feedback-scope">
      {pufu.model === 'local-pufu-template' && (
        <p className="pufu-demo-note">
          {t('ui.pufu_editor.local_demo_without_ai_a_template_proposal_is_created')}
        </p>
      )}
      <div className="pufu-phase-bar">
        <div
          className="pufu-phase-navigation"
          data-share-phase-navigation
          role="group"
          aria-label={t('ui.pufu_editor.switch_phase')}
        >
          {editor.number > 1 && (
            <button
              className="icon-button pufu-phase-previous"
              data-feedback-action="phase"
              aria-label={t('ui.pufu_editor.previous_phase')}
              disabled={busy}
              onClick={() => selectPhase(editor.number - 1)}
            >
              <Triangle size={12} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </button>
          )}
          <span className="pufu-phase-number" aria-live="polite">
            {t('phase.number', { number: editor.number })}
          </span>
          {editor.number < currentPhase && (
            <button
              className="icon-button pufu-phase-next"
              data-feedback-action="phase"
              aria-label={t('ui.pufu_editor.next_phase')}
              disabled={busy}
              onClick={() => selectPhase(editor.number + 1)}
            >
              <Triangle size={12} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="pufu-toolbar share-anchor">
        <ShareLink
          source={{ projectId: pufu.project_id }}
          target={{ kind: 'pufu', id: pufu.id, phase: savedPhase.number }}
        />
        <div className="pufu-toolbar-actions">
          <button
            className="button secondary"
            data-feedback-action="download"
            disabled={busy || !!trial}
            onClick={() => {
              setError('');
              setDownloadOpen(true);
            }}
          >
            {trial ? (
              <LockKeyhole size={16} aria-hidden="true" />
            ) : (
              <Download size={16} aria-hidden="true" />
            )}
            {t('ui.pufu_editor.download')}
            {trial && ` ${t('trial.after_login')}`}
          </button>
          {isLatest && (
            <button
              className="button secondary"
              disabled={busy}
              data-feedback-action="save"
              onClick={() => save(true)}
            >
              <Plus size={17} aria-hidden="true" />
              {t('ui.pufu_editor.add_phase')}
            </button>
          )}
        </div>
      </div>
      {isLatest && (
        <p className="field-hint pufu-phase-help">
          {trial
            ? t('trial.phase_hint')
            : t('ui.pufu_editor.you_can_edit_text_and_comments_in_every_phase')}
        </p>
      )}
      <PufuImagePreview score={savedPhase.score} phase={editor.number} onEdit={openEditor} />
      <Comments targetType="pufu" targetId={pufu.id} phase={editor.number} />
      {!editing && !downloadOpen && error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {!editing && notice && (
        <p className="toast" role="status">
          <Check size={17} aria-hidden="true" />
          {notice}
        </p>
      )}
      {downloadOpen && (
        <PufuModal
          title={t('ui.pufu_editor.choose_download_format')}
          wide={false}
          busy={busy}
          onClose={() => {
            setDownloadOpen(false);
          }}
        >
          <div className="pufu-download-options" aria-busy={busy}>
            <button className="button secondary" disabled={busy} onClick={() => download('json')}>
              JSON
            </button>
            <button className="button secondary" disabled={busy} onClick={() => download('png')}>
              {t('ui.pufu_editor.image_png')}
            </button>
          </div>
          {busy && (
            <p className="content-loading" role="status">
              <LoaderCircle className="spin" size={17} aria-hidden="true" />
              {t('ui.pufu_editor.preparing_download')}
            </p>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </PufuModal>
      )}
      {editing && (
        <PufuModal
          title={t('ui.pufu_editor.edit_pufu_phase_value', { value0: editor.number })}
          onClose={closeEditor}
          busy={busy}
        >
          <div className="pufu-toolbar">
            <span className="field-hint" role="status">
              {trial
                ? t('trial.unsaved')
                : dirty
                  ? t('ui.pufu_editor.unsaved_changes')
                  : t('ui.pufu_editor.saved')}
            </span>
            <div className="pufu-toolbar-actions">
              <button
                className="button primary"
                disabled={busy}
                data-feedback-action="save"
                onClick={() => save()}
              >
                {busy ? (
                  <LoaderCircle className="spin" size={17} aria-hidden="true" />
                ) : (
                  <Save size={17} aria-hidden="true" />
                )}
                {trial ? t('trial.apply') : busy ? t('ui.app.saving') : t('ui.app.save')}
              </button>
            </div>
          </div>
          {!trial && (
            <details className="pufu-json-import-panel">
              <summary>{t('pufu.import_json')}</summary>
              <PufuJsonImport
                disabled={busy}
                onBusyChange={(value) => {
                  setBusy(value);
                }}
                onError={(message) => {
                  if (message) reportFeedback('import', 'validation');
                  setError(message);
                  setNotice('');
                }}
                onImport={importScore}
              />
            </details>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="toast" role="status">
              <Check size={17} aria-hidden="true" />
              {notice}
            </p>
          )}
          <div className="pufu-editor-shell" inert={busy} aria-busy={busy}>
            <ResponsivePufuScore
              key={`${editorKey}-${importVersion}`}
              uniqueKey={editorKey}
              initScore={editor.score}
              lang={languages[language].editorLanguage}
              feedback
              dark={theme === 'dark'}
            />
          </div>
        </PufuModal>
      )}
      {(pufu.context.userMemory || pufu.context.projectMemory) && (
        <p className="pufu-memory-caption">
          {t('ui.pufu_editor.memory_used_for_generation_you')}{' '}
          {pufu.context.userMemory
            ? t('ui.pufu_editor.as_of_value', {
                value0: memoryDate(pufu.context.userMemory.updated_at),
              })
            : t('ui.pufu_editor.not_created')}{' '}
          {t('ui.pufu_editor.project')}{' '}
          {pufu.context.projectMemory
            ? t('ui.pufu_editor.as_of_value', {
                value0: memoryDate(pufu.context.projectMemory.updated_at),
              })
            : t('ui.pufu_editor.not_created')}
        </p>
      )}
      <p className="pufu-credit">
        <a href="https://github.com/goto-lab/pufu-editor" target="_blank" rel="noreferrer">
          {t('ui.public_pufu_score.pufu_editor')}
        </a>{' '}
        © 2024 Gotolab ·{' '}
        <a href="/licenses/pufu-editor.txt" target="_blank" rel="noreferrer">
          BSD-3-Clause
        </a>
      </p>
    </div>
  );
}
