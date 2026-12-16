import { Share2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type {
  Publication,
  PublicProjectDetail,
  PublicPufu,
  PublicQuestion,
  PublicStock,
} from '../../../shared/public-project';
import { publicHref } from '../../../shared/public-route';
import type { ShareTarget } from '../../../shared/resonance-tags';
import { isYouTubeUrl, youtubeDisplayTitle } from '../../../shared/youtube';
import { Spinner } from '../../components/Spinner';
import { t, useLanguage } from '../../i18n/i18n';
import { useTrial } from '../trial/context';
import { ShareActions } from './ShareActions';
import { useResource } from './useResource';

type ShareButtonProps = {
  target: ShareTarget;
  visibility?: { open: boolean; onChange: (open: boolean) => void };
};

type PublicShareContent =
  | { project: Pick<PublicProjectDetail, 'name'> }
  | { stock: Pick<PublicStock, 'title' | 'source_url'> }
  | { question: Pick<PublicQuestion, 'text'> }
  | { pufu: Pick<PublicPufu, 'title' | 'score'> };

type ShareLinkProps = ShareButtonProps & {
  source: { publicId: string; content: PublicShareContent } | { projectId: string };
};
type Verification = {
  revision: number;
  refreshing: boolean;
  error?: string;
  reload: () => void;
};

function sharePath(publicId: string, target: ShareTarget) {
  const base = `/p/${encodeURIComponent(publicId)}`;
  if (target.kind === 'project') return base;
  const detail = publicHref(base, `#${target.kind}/${encodeURIComponent(target.id)}`);
  return target.kind === 'pufu' ? `${detail}?phase=${target.phase}` : detail;
}

function shareHeadline(content: PublicShareContent) {
  if ('project' in content) return content.project.name;
  if ('question' in content) return content.question.text ?? '';
  if ('pufu' in content) return content.pufu.title || content.pufu.score.gainingGoal.text;
  const { title, source_url: sourceUrl } = content.stock;
  return sourceUrl && isYouTubeUrl(sourceUrl) ? youtubeDisplayTitle(title) : title;
}

export function ShareLink({ source, ...buttonProps }: ShareLinkProps) {
  if (useTrial()) return null;
  return 'projectId' in source ? (
    <OwnerShareLink key={source.projectId} {...buttonProps} projectId={source.projectId} />
  ) : (
    <ShareButton {...buttonProps} publicId={source.publicId} content={source.content} />
  );
}

function OwnerShareLink({ projectId, ...buttonProps }: ShareButtonProps & { projectId: string }) {
  const { data, ...verification } = useResource<{ publication: Publication }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/publication?include_view_stats=false`,
    { keepPrevious: true },
  );
  const { reload } = verification;
  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') reload();
    }
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [reload]);
  const publication = data?.publication;
  if (!publication?.is_public || !publication.public_id) return null;
  return (
    <ShareButton
      {...buttonProps}
      key={publication.public_id}
      publicId={publication.public_id}
      verification={verification}
    />
  );
}

function ShareButton({
  target,
  publicId,
  visibility,
  verification,
  content,
}: ShareButtonProps & { publicId: string } & (
    | { verification: Verification; content?: never }
    | { verification?: never; content: PublicShareContent }
  )) {
  useLanguage();
  const [localOpen, setLocalOpen] = useState(false);
  const open = visibility?.open ?? localOpen;
  const setOpen = visibility?.onChange ?? setLocalOpen;
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const path = sharePath(publicId, target);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!open || !next || event.currentTarget.contains(next)) return;
        if (target.kind === 'pufu' && next.closest('[data-share-phase-navigation]')) return;
        setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        className="share-link"
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        disabled={verification?.refreshing && !open}
        onClick={() => setOpen(!open)}
      >
        <Share2 size={16} aria-hidden="true" />
        <span>{t('share.open')}</span>
      </button>
      {open && (
        <section className="share-panel" id={panelId} aria-labelledby={`${panelId}-title`}>
          <div className="share-panel-heading">
            <h2 id={`${panelId}-title`}>
              {target.kind === 'pufu'
                ? t('share.pufu', { number: target.phase })
                : t(`share.${target.kind}`)}
            </h2>
            <button
              type="button"
              className="icon-button"
              onClick={close}
              aria-label={t('share.close')}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {verification ? (
            <VerifiedShareDetails
              key={path}
              path={path}
              target={target}
              publicId={publicId}
              publication={verification}
            />
          ) : (
            <ShareActions
              key={path}
              path={path}
              target={target}
              publicId={publicId}
              headline={shareHeadline(content)}
            />
          )}
        </section>
      )}
    </div>
  );
}

function VerifiedShareDetails({
  path,
  publication,
  ...share
}: {
  path: string;
  publication: Verification;
  target: ShareTarget;
  publicId: string;
}) {
  const target = useResource<PublicShareContent>(path.replace(/^\/p\//, '/api/public/projects/'), {
    keepPrevious: true,
    revision: publication.revision,
  });
  const error = publication.error ?? target.error;
  const suspended = publication.refreshing || target.refreshing || Boolean(error);
  return (
    <>
      {suspended && (
        <ShareLoading
          error={error}
          retry={publication.error ? publication.reload : target.reload}
        />
      )}
      {target.data != null && (
        <ShareActions
          key={path}
          path={path}
          {...share}
          headline={shareHeadline(target.data)}
          canRegenerate
          suspended={suspended}
        />
      )}
    </>
  );
}

function ShareLoading({ error, retry }: { error?: string; retry: () => void }) {
  return error ? (
    <>
      <p role="alert">{error}</p>
      <button type="button" className="button secondary" onClick={retry}>
        {t('ui.app.reload')}
      </button>
    </>
  ) : (
    <p role="status" className="share-loading">
      <Spinner />
      {t('ui.public_projects.loading')}
    </p>
  );
}
