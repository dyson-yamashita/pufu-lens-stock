import { createPufuSvg } from '@pufu-lens/pufu-image';
import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { PufuScore } from '../../../shared/pufu';
import { pufuImageLabels } from '../../../shared/pufu-image-labels';
import { t, useLanguage } from '../../i18n/i18n';
import { useTheme } from '../settings/theme';
import PufuImageModal from './PufuImageModal';

export function PufuCredit() {
  return (
    <p className="pufu-credit">
      <a href="https://github.com/goto-lab/pufu-editor" target="_blank" rel="noreferrer">
        {t('ui.public_pufu_score.pufu_editor')}
      </a>{' '}
      © 2024 Gotolab ·{' '}
      <a href="/licenses/pufu-editor.txt" target="_blank" rel="noreferrer">
        BSD-3-Clause
      </a>
    </p>
  );
}

export default function PufuImagePreview({
  score,
  phase,
  onEdit,
}: {
  score: PufuScore;
  phase: number;
  onEdit?: () => void;
}) {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const image = useMemo(() => {
    try {
      return {
        __html: createPufuSvg(score, {
          showProgress: false,
          theme,
          labels: pufuImageLabels(language),
          language,
        }),
      };
    } catch {
      return null;
    }
  }, [score, theme, language]);
  return (
    <div className="pufu-image-preview">
      {image ? (
        <button
          className="pufu-image-open"
          aria-label={t('ui.pufu_image_preview.enlarge_pufu_phase_value', { value0: phase })}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setExpanded(true);
          }}
        >
          {/* createPufuSvgは入力の文章・属性をXMLエスケープしてSVGを生成する。 */}
          <span
            role="img"
            aria-label={t('ui.pufu_image_modal.pufu_phase_value', { value0: phase })}
            dangerouslySetInnerHTML={image}
          />
        </button>
      ) : (
        <p className="field-hint" role="status">
          {t('ui.pufu_image_preview.cannot_display_the_pufu_image')}
          {onEdit
            ? t('ui.pufu_image_preview.use_edit_to_review_and_edit_its_content')
            : t('ui.pufu_image_preview.the_publisher_needs_to_review_its_content')}
        </p>
      )}
      {onEdit && (
        <div className="pufu-image-actions">
          <button
            className="button secondary"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              onEdit();
            }}
          >
            <Pencil size={16} aria-hidden="true" />
            {t('ui.pufu_image_preview.edit')}
          </button>
        </div>
      )}
      {expanded && image && (
        <PufuImageModal image={image} phase={phase} onClose={() => setExpanded(false)} />
      )}
    </div>
  );
}
