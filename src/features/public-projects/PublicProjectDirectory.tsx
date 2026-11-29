import { ArrowRight } from 'lucide-react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Language } from '../../../shared/locale';
import {
  normalizePublicProjectSort,
  type PublicList,
  type PublicProject,
} from '../../../shared/public-project';
import { homePath } from '../../../shared/site-paths';
import BrandLogo from '../../components/BrandLogo';
import { t, translateUi, useLanguage } from '../../i18n/i18n';
import { Pagination } from './PublicLayout';
import { PublicProjectGrid } from './PublicProjectGrid';
import { initialPublicPage } from './public-routing';
import { ResourceState } from './ResourceState';
import { useResource } from './useResource';

export function PublicProjectDirectoryShell({
  language,
  children,
}: {
  language: Language;
  children?: ReactNode;
}) {
  const tr = (key: string) => translateUi(language, key);
  return (
    <div className="public-page">
      <header className="public-header">
        <a href={homePath(language)} className="brand">
          <BrandLogo />
        </a>
        <a className="text-link" href={homePath(language)}>
          {tr('ui.public_projects.home')}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </header>
      <main className="public-main">
        <h1>{tr('ui.public_projects.directory')}</h1>
        <p className="public-lead">
          {tr('ui.public_projects.discover_your_next_idea_through_someone_else_s_interests')}
        </p>
        {children}
      </main>
      <footer className="public-footer">
        {tr('ui.public_projects.pufu_lens_connect_knowledge_into_memory')}
      </footer>
    </div>
  );
}

export function PublicProjectDirectory() {
  const { language } = useLanguage();
  const sortId = useId();
  const [page, setPage] = useState(initialPublicPage);
  const [sort, setSort] = useState(() =>
    normalizePublicProjectSort(new URLSearchParams(window.location.search).get('sort')),
  );
  const params = new URLSearchParams({ page: String(page) });
  if (sort === 'oldest') params.set('sort', sort);
  const { data, error, reload } = useResource<PublicList<PublicProject>>(
    `/api/public/projects?${params}`,
  );
  useEffect(() => {
    document.title = `${translateUi(language, 'ui.public_projects.directory')} | Pufu Lens`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        translateUi(
          language,
          'ui.public_projects.discover_your_next_idea_through_someone_else_s_interests',
        ),
      );
  }, [language]);

  function changeSort(value: string) {
    const next = normalizePublicProjectSort(value);
    const url = new URL(window.location.href);
    url.searchParams.delete('page');
    if (next === 'oldest') url.searchParams.set('sort', next);
    else url.searchParams.delete('sort');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    setSort(next);
    setPage(1);
  }

  return (
    <PublicProjectDirectoryShell language={language}>
      <div className="public-directory-sort">
        <label htmlFor={sortId}>{t('ui.public_projects.directory_sort')}</label>
        <select id={sortId} value={sort} onChange={(event) => changeSort(event.target.value)}>
          <option value="newest">{t('ui.public_projects.published_newest_first')}</option>
          <option value="oldest">{t('ui.public_projects.published_oldest_first')}</option>
        </select>
      </div>
      {!data ? (
        <ResourceState error={error} retry={reload} />
      ) : (
        <>
          {data.items.length > 0 ? (
            <PublicProjectGrid projects={data.items} heading="h2" />
          ) : (
            <p className="public-message">{t('ui.public_projects.no_public_projects_yet')}</p>
          )}
          <Pagination page={page} hasMore={data.has_more} onChange={setPage} />
        </>
      )}
    </PublicProjectDirectoryShell>
  );
}
