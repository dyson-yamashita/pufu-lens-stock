import { CircleHelp, Layers, Network, Settings, Sparkles } from 'lucide-react';
import { useId } from 'react';
import { t } from '../i18n/i18n';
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
  const footprintStatusId = useId();
  const memoryLabel = t(route.projectId ? 'ui.app.memory_footprints' : 'ui.app.memory');
  return (
    <>
      <div
        className={`detail-tabs library-tabs${route.projectId ? ' project-tabs' : ''}`}
        aria-label={route.projectId ? t('ui.app.project_views') : t('ui.app.library_views')}
      >
        <ProjectContentTabs
          view={route.view}
          navigate={(view) => navigate(view, route.projectId)}
        />
        <button
          className={route.view === 'memory' ? 'active' : ''}
          aria-pressed={route.view === 'memory'}
          aria-label={memoryLabel}
          aria-describedby={footprintsPending ? footprintStatusId : undefined}
          onClick={() => navigate('memory', route.projectId)}
        >
          <Sparkles size={16} aria-hidden="true" />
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
            className={route.view === 'settings' ? 'active' : ''}
            aria-pressed={route.view === 'settings'}
            onClick={() => navigate('settings', route.projectId)}
          >
            <Settings size={16} aria-hidden="true" />
            {t('ui.app.settings')}
          </button>
        )}
      </div>
    </>
  );
}

export type ContentView = 'stocks' | 'questions' | 'pufus';

export function ProjectContentTabs({
  view,
  navigate,
}: {
  view: Route['view'];
  navigate: (view: ContentView) => void;
}) {
  return (
    <>
      <button
        className={view === 'stocks' ? 'active' : ''}
        aria-pressed={view === 'stocks'}
        onClick={() => navigate('stocks')}
      >
        <Layers size={16} aria-hidden="true" />
        {t('ui.app.stocks')}
      </button>
      <button
        className={view === 'questions' ? 'active' : ''}
        aria-pressed={view === 'questions'}
        onClick={() => navigate('questions')}
      >
        <CircleHelp size={16} aria-hidden="true" />
        {t('ui.app.questions_insights')}
      </button>
      <button
        className={view === 'pufus' ? 'active' : ''}
        aria-pressed={view === 'pufus'}
        onClick={() => navigate('pufus')}
      >
        <Network className="pufu-icon" size={16} aria-hidden="true" />
        {t('ui.app.pufu')}
      </button>
    </>
  );
}
