import { CircleHelp, Layers, LockKeyhole, Network, Settings, Sparkles } from 'lucide-react';
import { useId } from 'react';
import { t } from '../i18n/i18n';
import { useTrial } from '../features/trial/context';
import type { Route } from './navigation';

type Props = {
  route: Route;
  footprintsPending: boolean;
  navigate: (
    view:
      | 'memory'
      | 'stocks'
      | 'stock'
      | 'shortcuts'
      | 'mcp'
      | 'sns'
      | 'announcements'
      | 'profile'
      | 'questions'
      | 'pufus'
      | 'settings'
      | 'question'
      | 'resolve'
      | 'pufu',
    projectId?: string | null,
  ) => void;
};
export function AppLibraryTabs({ route, footprintsPending, navigate }: Props) {
  const trial = useTrial();
  const trialNoteId = useId();
  const footprintStatusId = useId();
  const memoryLabel = t(route.projectId ? 'ui.app.memory_footprints' : 'ui.app.memory');
  return (
    <>
      <div
        className={`detail-tabs library-tabs${route.projectId ? ' project-tabs' : ''}`}
        aria-label={route.projectId ? t('ui.app.project_views') : t('ui.app.library_views')}
      >
        <button
          className={route.view === 'stocks' ? 'active' : ''}
          aria-pressed={route.view === 'stocks'}
          onClick={() => navigate('stocks', route.projectId)}
        >
          <Layers size={16} aria-hidden="true" />
          {t('ui.app.stocks')}
        </button>
        <button
          className={route.view === 'questions' ? 'active' : ''}
          aria-pressed={route.view === 'questions'}
          onClick={() => navigate('questions', route.projectId)}
        >
          <CircleHelp size={16} aria-hidden="true" />
          {t('ui.app.questions_insights')}
        </button>
        <button
          className={route.view === 'pufus' ? 'active' : ''}
          aria-pressed={route.view === 'pufus'}
          onClick={() => navigate('pufus', route.projectId)}
        >
          <Network className="pufu-icon" size={16} aria-hidden="true" />
          {t('ui.app.pufu')}
        </button>
        <button
          disabled={!!trial}
          className={route.view === 'memory' ? 'active' : ''}
          aria-pressed={route.view === 'memory'}
          aria-label={memoryLabel}
          aria-describedby={trial ? trialNoteId : footprintsPending ? footprintStatusId : undefined}
          onClick={() => navigate('memory', route.projectId)}
        >
          {trial ? (
            <LockKeyhole size={14} aria-hidden="true" />
          ) : (
            <Sparkles size={16} aria-hidden="true" />
          )}
          <span className="library-tab-memory-label">
            {memoryLabel}
            {footprintsPending && (
              <span className="library-tab-footprint-status" id={footprintStatusId}>
                {t('footprints.generating')}
              </span>
            )}
          </span>
        </button>
        {route.projectId && (
          <button
            disabled={!!trial}
            className={route.view === 'settings' ? 'active' : ''}
            aria-pressed={route.view === 'settings'}
            aria-describedby={trial ? trialNoteId : undefined}
            onClick={() => navigate('settings', route.projectId)}
          >
            {trial ? (
              <LockKeyhole size={14} aria-hidden="true" />
            ) : (
              <Settings size={16} aria-hidden="true" />
            )}
            {t('ui.app.settings')}
          </button>
        )}
      </div>
      {trial && (
        <p id={trialNoteId} className="trial-tabs-note">
          <LockKeyhole size={13} aria-hidden="true" />
          {route.projectId ? t('trial.project_tabs') : t('trial.memory')}
        </p>
      )}
    </>
  );
}
