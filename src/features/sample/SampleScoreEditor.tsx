import { getScoreJson, setScore } from '@goto-lab/pufu-editor';
import { useEffect, useRef, useState } from 'react';
import { languages } from '../../../shared/locale';
import { pufuScoreSchema, type PufuScore } from '../../../shared/pufu';
import { t, useLanguage } from '../../i18n/i18n';
import PufuModal from '../pufu/PufuModal';
import ResponsivePufuScore from '../pufu/ResponsivePufuScore';
import { useTheme } from '../settings/theme';
import { meetingScore } from './project';

const editorKey = 'sample-project';

export default function SampleScoreEditor({
  score,
  onApply,
  onClose,
}: {
  score: PufuScore;
  onApply: (score: PufuScore) => void;
  onClose: () => void;
}) {
  const { language } = useLanguage();
  const { theme } = useTheme();
  // ProjectScore mutates its input. Keep the currently displayed plan intact until Apply.
  const [draft] = useState(() => structuredClone(score));
  const [error, setError] = useState('');
  const shell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = shell.current!;
    // On narrow screens the first measure starts beyond the visible part of the score.
    let framed = false;
    // The editor labels multiple fields “textbox”. Use its localized prompts for accessible names.
    const labelFields = () => {
      for (const field of root.querySelectorAll('textarea')) {
        if (field.placeholder) field.setAttribute('aria-label', field.placeholder);
        field.autocomplete = 'off';
        // The editor enables the scrollable region only after measuring its container.
        if (!framed && field.matches('[role="region"] textarea[role="measure"]')) {
          field.scrollIntoView({ block: 'nearest', inline: 'center' });
          framed = true;
        }
      }
    };
    labelFields();
    const observer = new MutationObserver(labelFields);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributeFilter: ['placeholder', 'role'],
    });
    return () => {
      observer.disconnect();
      // The editor keeps its own module-level store after the dialog closes.
      setScore(editorKey, JSON.stringify(meetingScore('time')));
    };
  }, []);
  function apply() {
    const json = getScoreJson(editorKey);
    const result = pufuScoreSchema.safeParse(json && JSON.parse(json));
    if (!result.success) {
      setError(t('ui.pufu_editor.keep_each_text_within_1_200_characters_each_comment'));
      return;
    }
    onApply(result.data);
  }
  return (
    <PufuModal title={t('ui.pufu_editor.edit_pufu_phase_value', { value0: 1 })} onClose={onClose}>
      <div className="pufu-toolbar">
        <span className="field-hint">{t('sample.unsaved')}</span>
        <button className="button primary" onClick={apply}>
          {t('sample.apply')}
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div
        className="pufu-editor-shell"
        ref={shell}
        spellCheck={false}
        onFocusCapture={({ target }) => {
          if (target instanceof HTMLTextAreaElement && target.closest('[role="region"]')) {
            target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        }}
      >
        <ResponsivePufuScore
          uniqueKey={editorKey}
          initScore={draft}
          lang={languages[language].editorLanguage}
          feedback
          dark={theme === 'dark'}
        />
      </div>
    </PufuModal>
  );
}
