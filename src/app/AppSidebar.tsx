import {
  Archive,
  Bell,
  BookOpen,
  ChevronRight,
  CircleHelp,
  Layers,
  LogOut,
  LockKeyhole,
  Network,
  Plug,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { Config, Project, User } from '../../shared/domain';
import { Brand } from '../components/Brand';
import { applicationError, manualHref, t } from '../i18n/i18n';
import { send } from '../lib/api';
import type { Route } from './navigation';
import type { ModalState } from './types';

type Props = {
  projects: Project[];
  mobileNav: boolean;
  sidebarOpen: boolean;
  isMobile: boolean;
  setMobileNav: Dispatch<SetStateAction<boolean>>;
  setDesktopNavCollapsed: Dispatch<SetStateAction<boolean>>;
  route: Route;
  filterProject: (projectId: string | null) => void;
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
  allQuestionsActive: boolean;
  allPufusActive: boolean;
  setModal: Dispatch<SetStateAction<ModalState>>;
  integrationTab: 'shortcuts' | 'mcp' | 'sns' | null;
  user: User | null;
  config: Config;
  setUser: Dispatch<SetStateAction<User | null | undefined>>;
  setError: Dispatch<SetStateAction<string>>;
};
export function AppSidebar({
  projects,
  mobileNav,
  sidebarOpen,
  isMobile,
  setMobileNav,
  setDesktopNavCollapsed,
  route,
  filterProject,
  navigate,
  allQuestionsActive,
  allPufusActive,
  setModal,
  integrationTab,
  user,
  config,
  setUser,
  setError,
}: Props) {
  const trialLock = !user && <LockKeyhole size={16} aria-hidden="true" />;
  const archived = projects.filter((project) => project.archived);
  const projectButton = (project: Project, index: number) => (
    <button
      key={project.id}
      className={`nav-item project-nav ${route.projectId === project.id ? 'active' : ''}`}
      onClick={() => navigate('stocks', project.id)}
    >
      <span className={`project-dot tone-${index % 4}`} />
      <span className="truncate">{project.name}</span>
      <span className="nav-count">{project.count}</span>
    </button>
  );
  const listedProjects = projects.filter((project) => project.show_in_all_lists !== false);
  const allCount = listedProjects.reduce((count, project) => count + project.count, 0);
  const allQuestionCount = listedProjects.reduce(
    (count, project) => count + project.question_count,
    0,
  );
  const allPufuCount = listedProjects.reduce((count, project) => count + project.pufu_count, 0);
  return (
    <>
      <aside className={`sidebar ${mobileNav ? 'nav-open' : ''}`} id="sidebar" inert={!sidebarOpen}>
        <Brand />
        <button
          id="sidebar-close"
          className="icon-button sidebar-close"
          aria-label={t('ui.app.close_menu')}
          onClick={() => {
            if (isMobile) setMobileNav(false);
            else {
              setDesktopNavCollapsed(true);
              window.requestAnimationFrame(() =>
                document.getElementById('sidebar-toggle')?.focus(),
              );
            }
          }}
        >
          <X size={19} aria-hidden="true" />
        </button>
        {!user && (
          <p id="trial-sidebar-note" className="trial-sidebar-note">
            <LockKeyhole size={13} aria-hidden="true" />
            {t('trial.sidebar_login')}
          </p>
        )}
        <nav aria-label={t('ui.app.main_navigation')}>
          <button
            className={`nav-item ${route.view === 'stocks' && !route.projectId ? 'active' : ''}`}
            aria-current={route.view === 'stocks' && !route.projectId ? 'page' : undefined}
            onClick={() => {
              filterProject(null);
              navigate('stocks');
            }}
          >
            <Layers size={19} aria-hidden="true" />
            {t('ui.app.all_stocks')}
            <span className="nav-count">{allCount}</span>
          </button>
          <button
            className={`nav-item ${allQuestionsActive ? 'active' : ''}`}
            aria-current={allQuestionsActive ? 'page' : undefined}
            onClick={() => {
              filterProject(null);
              navigate('questions');
            }}
          >
            <CircleHelp size={19} aria-hidden="true" />
            {t('ui.app.all_questions_insights')}
            <span className="nav-count">{allQuestionCount}</span>
          </button>
          <button
            className={`nav-item ${allPufusActive ? 'active' : ''}`}
            aria-current={allPufusActive ? 'page' : undefined}
            onClick={() => {
              filterProject(null);
              navigate('pufus');
            }}
          >
            <Network className="pufu-icon" size={19} aria-hidden="true" />
            {t('ui.app.all_pufu')}
            <span className="nav-count">{allPufuCount}</span>
          </button>
          <button
            disabled={!user}
            aria-describedby={!user ? 'trial-sidebar-note' : undefined}
            className={`nav-item ${route.view === 'memory' && !route.projectId ? 'active' : ''}`}
            onClick={() => navigate('memory')}
          >
            {trialLock || <Sparkles size={19} aria-hidden="true" />}
            {t('ui.app.your_memory')}
          </button>
          <div className="nav-section">
            <span>{t('ui.app.projects')}</span>
            <button
              className="icon-button small"
              disabled={!user}
              aria-describedby={!user ? 'trial-sidebar-note' : undefined}
              aria-label={t('ui.app.create_project')}
              onClick={() => {
                setModal({ type: 'project' });
                setMobileNav(false);
              }}
            >
              {trialLock || <Plus size={17} />}
            </button>
          </div>
          {projects.filter((project) => !project.archived).map(projectButton)}
          {archived.length > 0 && (
            <details
              className="project-archive"
              open={archived.some((project) => project.id === route.projectId)}
            >
              <summary className="nav-item">
                <Archive size={18} aria-hidden="true" />
                <span>{t('project.archive')}</span>
                <span className="nav-count">{archived.length}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </summary>
              {archived.map(projectButton)}
            </details>
          )}
          {!projects.length && (
            <p className="sidebar-empty">
              {t('ui.app.create_your')}
              <br />
              {t('ui.app.first_project')}
            </p>
          )}
          <button
            disabled={!user}
            aria-describedby={!user ? 'trial-sidebar-note' : undefined}
            className="new-project"
            onClick={() => setModal({ type: 'project' })}
          >
            {trialLock || <Plus size={17} aria-hidden="true" />}
            {t('ui.app.add_project')}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            disabled={!user}
            aria-describedby={!user ? 'trial-sidebar-note' : undefined}
            className={`nav-item ${route.view === 'announcements' ? 'active' : ''}`}
            aria-current={route.view === 'announcements' ? 'page' : undefined}
            onClick={() => navigate('announcements')}
          >
            {trialLock || <Bell size={18} aria-hidden="true" />}
            {t('announcements.title')}
          </button>
          <a
            className="nav-item"
            href={manualHref()}
            target="_blank"
            rel="noreferrer"
            aria-label={t('ui.app.user_manual_opens_in_a_new_tab')}
          >
            <BookOpen size={18} aria-hidden="true" />
            {t('ui.app.user_manual')}
          </a>
          <button
            disabled={!user}
            aria-describedby={!user ? 'trial-sidebar-note' : undefined}
            className={`nav-item ${integrationTab ? 'active' : ''}`}
            aria-current={integrationTab ? 'page' : undefined}
            onClick={() => navigate('shortcuts')}
          >
            {trialLock || <Plug size={18} aria-hidden="true" />}
            {t('ui.app.integrations')}
          </button>
          {user && (
            <div className="user-row">
              <button
                type="button"
                className="user-profile"
                aria-label={t('ui.app.open_user_profile', { name: user.name })}
                aria-describedby={config.demo ? 'sidebar-demo-label' : undefined}
                aria-current={route.view === 'profile' ? 'page' : undefined}
                onClick={() => navigate('profile')}
              >
                <span className="avatar" aria-hidden="true">
                  {user.name.slice(0, 1)}
                </span>
                <span className="user-info">
                  <strong>{user.name}</strong>
                  {config.demo && <span id="sidebar-demo-label">{t('ui.app.local_demo')}</span>}
                </span>
              </button>
              <button
                className="icon-button"
                aria-label={t(config.hasSavedAccounts ? 'accounts.signOutAll' : 'ui.app.sign_out')}
                title={t(config.hasSavedAccounts ? 'accounts.signOutAll' : 'ui.app.sign_out')}
                onClick={async () => {
                  try {
                    if (config.hasSavedAccounts && !window.confirm(t('accounts.confirm'))) return;
                    await send('/api/v1/logout');
                    if (config.hasSavedAccounts) {
                      window.location.replace('/');
                      return;
                    }
                    setUser(null);
                  } catch (e) {
                    setError(applicationError((e as Error).message));
                  }
                }}
              >
                <LogOut size={17} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
