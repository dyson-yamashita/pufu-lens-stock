import { ArrowUpRight, Copy, Plus, RefreshCw, Share2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import tlds from 'tlds';
import {
  normalizeResonanceTag,
  resonanceTagLength,
  resonanceTags,
  type ResonanceRequest,
  type ResonanceResult,
  type ShareTarget,
} from '../../../shared/resonance-tags';
import { textLinks } from '../../../shared/text-links';
import { Spinner } from '../../components/Spinner';
import { t } from '../../i18n/i18n';
import { api } from '../../lib/api';

type TagDraft = { id: number; value: string };

const xLimit = 280;
const knownTlds = new Set(tlds);
const bareDomain =
  /(^|[\s(（「『【])((?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+([a-z]{2,63}))(?=$|[\s/#?:,.)）、。』」】])/gi;
const graphemes =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined;

function xLength(text: string) {
  // Estimate the length using the twitter-text v3 weights for text, URLs and emoji.
  // https://github.com/twitter/twitter-text/blob/master/config/v3.json
  const normalized = text
    .normalize('NFC')
    .replace(bareDomain, (match, prefix: string, domain: string, tld: string) =>
      knownTlds.has(tld.toLowerCase()) ? `${prefix}https://${domain}` : match,
    );
  let length = 0;
  for (const part of textLinks(normalized)) {
    if (part.href) {
      length += 23;
      continue;
    }
    const segments =
      graphemes?.segment(part.text) ?? Array.from(part.text, (segment) => ({ segment }));
    for (const { segment } of segments) {
      if (/\p{Emoji_Presentation}|\p{Emoji}\uFE0F|[0-9#*]\u20E3/u.test(segment)) {
        length += 2;
        continue;
      }
      for (const character of segment) {
        const point = character.codePointAt(0)!;
        const single =
          point <= 0x10ff ||
          (point >= 0x2000 && point <= 0x200d) ||
          (point >= 0x2010 && point <= 0x201f) ||
          (point >= 0x2032 && point <= 0x2037);
        length += single ? 1 : 2;
      }
    }
  }
  return length;
}

export function ShareActions({
  path,
  publicId,
  target,
  headline,
  canRegenerate = false,
  suspended = false,
}: {
  path: string;
  publicId: string;
  target: ShareTarget;
  headline: string;
  canRegenerate?: boolean;
  suspended?: boolean;
}) {
  const url = new URL(path, window.location.origin).href;
  const id = useId();
  const urlInput = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const addInput = useRef<HTMLInputElement>(null);
  const nextTag = useRef(0);
  const [notice, setNotice] = useState<
    'copied' | 'manual_copy' | 'text_copied' | 'manual_text_copy' | 'native_failed'
  >();
  const [includeTags, setIncludeTags] = useState(true);
  const [drafts, setDrafts] = useState<TagDraft[]>([]);
  const [newTag, setNewTag] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [generation, setGeneration] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const endpoint = `/api/public/projects/${encodeURIComponent(publicId)}/resonance-tags`;
  const { kind } = target;
  const targetId = 'id' in target ? target.id : undefined;
  const phase = 'phase' in target ? target.phase : undefined;

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 22000);
    let active = true;
    const load = (mode: ResonanceRequest['mode'], generationId?: string) =>
      api<ResonanceResult>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ kind, id: targetId, phase, mode, attempt: generationId }),
        signal: controller.signal,
      });

    async function generate() {
      try {
        let result = await load(attempt ? 'regenerate' : 'auto');
        while (result.status === 'pending' && !controller.signal.aborted) {
          await new Promise((resolve) => window.setTimeout(resolve, 1200));
          if (controller.signal.aborted) break;
          result = await load('check', result.attempt);
        }
        if (!active) return;
        if (result.status === 'ready') {
          setDrafts(result.tags.map((value) => ({ id: nextTag.current++, value })));
          setGeneration('ready');
        } else {
          setGeneration('unavailable');
        }
      } catch {
        if (active) setGeneration('unavailable');
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void generate();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [attempt, endpoint, kind, targetId, phase]);

  const tags = includeTags ? resonanceTags(drafts.map(({ value }) => value)) : [];
  const tagLine = tags.length ? '\n' + tags.map((tag) => '#' + tag).join(' ') : '';
  const title = headline.replace(/\r\n?/g, '\n').trim();
  const phaseLabel = phase === undefined ? '' : t('phase.number', { number: phase });
  const heading = [title, phaseLabel].filter(Boolean).join('\n');
  const text = heading ? `${heading}\n\n${url}${tagLine}` : url + tagLine;
  const length = xLength(text);
  const tooLong = length > xLimit;
  const xIntent = new URL('https://x.com/intent/tweet');
  xIntent.searchParams.set('text', text);
  const shareData = { text };
  const canShare =
    typeof navigator.share === 'function' && (navigator.canShare?.(shareData) ?? true);
  const addable = normalizeResonanceTag(newTag);
  const invalid =
    (newTag.trim() && !addable) ||
    drafts.some(({ value }) => value.trim() && !normalizeResonanceTag(value));

  function regenerate() {
    setGeneration('loading');
    setAttempt((value) => value + 1);
  }

  function addTag() {
    if (!addable) return;
    const draft = { id: nextTag.current++, value: addable };
    setDrafts([...drafts, draft]);
    setNewTag('');
    addInput.current?.focus();
  }

  async function copy(kind: 'url' | 'text') {
    try {
      await navigator.clipboard.writeText(kind === 'url' ? url : text);
      setNotice(kind === 'url' ? 'copied' : 'text_copied');
    } catch {
      const field = kind === 'url' ? urlInput.current : preview.current;
      field?.focus();
      field?.select();
      setNotice(kind === 'url' ? 'manual_copy' : 'manual_text_copy');
    }
  }

  async function share() {
    setNotice(undefined);
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setNotice('native_failed');
    }
  }

  return (
    <>
      <p>{t('share.public')}</p>
      <div className="share-field-heading">
        <label htmlFor={id}>{t('share.url')}</label>
        <button
          type="button"
          className="icon-button small"
          aria-label={t('share.copy')}
          title={t('share.copy')}
          disabled={suspended}
          onClick={() => void copy('url')}
        >
          <Copy size={16} aria-hidden="true" />
        </button>
        <span className="share-copy-status" role="status">
          {notice === 'copied' && t('ui.app.copied')}
        </span>
      </div>
      <input id={id} ref={urlInput} type="url" readOnly disabled={suspended} value={url} />

      <div className="share-text">
        <div className="share-field-heading">
          <label htmlFor={`${id}-text`}>{t('share.text')}</label>
          <button
            type="button"
            className="icon-button small"
            aria-label={t('share.copy_text')}
            title={t('share.copy_text')}
            disabled={suspended}
            onClick={() => void copy('text')}
          >
            <Copy size={16} aria-hidden="true" />
          </button>
          <span className="share-copy-status" role="status">
            {notice === 'text_copied' && t('ui.app.copied')}
          </span>
        </div>
        <textarea
          id={`${id}-text`}
          ref={preview}
          readOnly
          disabled={suspended}
          rows={5}
          value={text}
        />
        <p className="share-status" role="status">
          {notice === 'manual_text_copy' && t('share.manual_text_copy')}
        </p>
      </div>

      <fieldset className="share-tags">
        <legend>{t('share.resonance_tags')}</legend>
        <p>{t('share.resonance_description')}</p>
        <label className="share-tag-toggle">
          <input
            type="checkbox"
            checked={includeTags}
            onChange={(event) => setIncludeTags(event.target.checked)}
          />
          {t('share.resonance_include')}
        </label>
        {includeTags && (
          <>
            <div className="share-tag-fields">
              {drafts.map((draft, index) => (
                <div className="share-tag-row" key={draft.id}>
                  <span aria-hidden="true">#</span>
                  <input
                    type="text"
                    value={draft.value}
                    maxLength={resonanceTagLength + 1}
                    aria-label={t('share.resonance_tag', { number: index + 1 })}
                    disabled={generation === 'loading'}
                    onChange={(event) => {
                      const { value } = event.target;
                      setDrafts((items) =>
                        items.map((item) => (item.id === draft.id ? { ...item, value } : item)),
                      );
                    }}
                  />
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={t('share.resonance_remove', { number: index + 1 })}
                    disabled={generation === 'loading'}
                    onClick={() => {
                      addInput.current?.focus();
                      setDrafts((items) => items.filter((item) => item.id !== draft.id));
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
              <div className="share-tag-row">
                <span aria-hidden="true">#</span>
                <input
                  type="text"
                  ref={addInput}
                  value={newTag}
                  maxLength={resonanceTagLength + 1}
                  aria-label={t('share.resonance_new')}
                  placeholder={t('share.resonance_new')}
                  disabled={generation === 'loading'}
                  onChange={(event) => setNewTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      addTag();
                    }
                  }}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t('share.resonance_add')}
                  disabled={!addable || generation === 'loading'}
                  onClick={addTag}
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            {invalid && <p>{t('share.resonance_invalid', { limit: resonanceTagLength })}</p>}
            <div className="share-tag-actions">
              {canRegenerate && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={regenerate}
                  disabled={suspended || generation === 'loading'}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  {t('share.resonance_regenerate')}
                </button>
              )}
              <p className="share-tag-status" role="status">
                {generation === 'loading' && (
                  <>
                    <Spinner />
                    {t('share.resonance_loading')}
                  </>
                )}
                {generation === 'unavailable' && t('share.resonance_unavailable')}
              </p>
            </div>
          </>
        )}
      </fieldset>

      {tooLong && (
        <p role="status" className="share-limit">
          {t('share.x_limit', { length, limit: xLimit })}
        </p>
      )}
      <div className="share-actions">
        {tooLong || suspended ? (
          <button type="button" className="button secondary" disabled>
            {t('share.x')}
          </button>
        ) : (
          <a
            className="button secondary"
            href={xIntent.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ArrowUpRight size={16} aria-hidden="true" />
            {t('share.x')}
          </a>
        )}
        {canShare && (
          <button
            type="button"
            className="button secondary"
            disabled={suspended}
            onClick={() => void share()}
          >
            <Share2 size={16} aria-hidden="true" />
            {t('share.native')}
          </button>
        )}
      </div>
      <p className="share-status" role="status">
        {(notice === 'manual_copy' || notice === 'native_failed') && t(`share.${notice}`)}
      </p>
    </>
  );
}
