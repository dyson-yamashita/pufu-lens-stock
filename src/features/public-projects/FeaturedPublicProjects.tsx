import { ArrowRight } from 'lucide-react';
import type { PublicProject } from '../../../shared/public-project';
import { publicProjectsPath } from '../../../shared/site-paths';
import { t, useLanguage } from '../../i18n/i18n';
import { PublicProjectGrid } from './PublicProjectGrid';
import { ResourceState } from './ResourceState';
import { useResource } from './useResource';

export default function FeaturedPublicProjects() {
  const { language } = useLanguage();
  const { data, error, reload } = useResource<{ items: PublicProject[] }>(
    '/api/public/featured-projects',
  );
  return (
    <section
      id="public-projects"
      className="public-directory"
      aria-labelledby="public-directory-heading"
    >
      <div className="public-section-heading">
        <div>
          <h2 id="public-directory-heading">{t('ui.public_projects.public_projects')}</h2>
          <p className="public-lead">
            {t('ui.public_projects.discover_your_next_idea_through_someone_else_s_interests')}
          </p>
        </div>
        <a className="text-link" href={publicProjectsPath(language)}>
          {t('ui.public_projects.directory')}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      {!data ? (
        <ResourceState error={error} retry={reload} />
      ) : (
        data.items.length > 0 && <PublicProjectGrid projects={data.items} heading="h3" />
      )}
    </section>
  );
}
