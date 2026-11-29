import { ArrowRight, CircleHelp, Globe, Layers, Network } from 'lucide-react';
import type { PublicProject } from '../../../shared/public-project';
import { t, useLanguage } from '../../i18n/i18n';

export function PublicProjectGrid({
  projects,
  heading: Heading,
}: {
  projects: PublicProject[];
  heading: 'h2' | 'h3';
}) {
  useLanguage();
  return (
    <div className="public-project-grid">
      {projects.map((project) => (
        <a
          className="public-project-card"
          key={project.public_id}
          href={`/p/${encodeURIComponent(project.public_id)}`}
        >
          <div className="public-project-card-top">
            <span className="public-badge">
              <Globe size={13} aria-hidden="true" />
              {t('ui.public_projects.public')}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </div>
          <Heading title={project.name}>{project.name}</Heading>
          <p>
            {project.public_description ||
              t('ui.public_projects.sharing_collected_stocks_and_the_questions_and_insights_they')}
          </p>
          <div className="public-card-footer">
            <span>
              <Layers size={16} aria-hidden="true" />
              {project.stock_count}
              {t('ui.public_projects.stocks')}
            </span>
            <span>
              <CircleHelp size={16} aria-hidden="true" />
              {project.question_count}
              {t('ui.public_projects.questions_insights')}
            </span>
            <span>
              <Network size={16} aria-hidden="true" />
              {project.pufu_count}
              {t('ui.public_projects.pufus')}
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}
