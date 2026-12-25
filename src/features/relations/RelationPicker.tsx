import { useTrial } from '../trial/context';
import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { Fragment, useEffect, useId, useState } from 'react';
import { applicationError, t, useLanguage } from '../../i18n/i18n';
import { api } from '../../lib/api';
export type RelationOption = {
  id: string;
  label: string;
};
export default function RelationPicker({
  kind,
  projectId,
  value,
  onChange,
  disabled = false,
  single = false,
  candidateFilter,
}: {
  kind: 'stocks' | 'questions';
  projectId: string;
  value: RelationOption[];
  onChange: (value: RelationOption[]) => void;
  disabled?: boolean;
  single?: boolean;
  candidateFilter?: 'inline' | 'collapsible';
}) {
  useLanguage();
  const trial = useTrial();
  const id = useId();
  const label = kind === 'stocks' ? t('ui.app.stocks') : t('ui.app.questions_insights');
  const collapsible = candidateFilter === 'collapsible';
  const Filter = collapsible ? 'details' : Fragment;
  const filterLabel = candidateFilter
    ? t('relation.filter_candidates', { label })
    : t('relation.search', { label });
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<RelationOption[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({ project_id: projectId, q: search, page: String(page) });
    if (kind === 'questions') params.set('status', 'ready');
    const load = (): Promise<{
      stocks?: {
        id: string;
        title: string;
      }[];
      questions?: {
        id: string;
        text: string | null;
      }[];
      total: number;
    }> =>
      trial
        ? Promise.resolve(trial[kind](params))
        : api(`/api/v1/${kind}?${params}`, { signal: controller.signal });
    void load()
      .then((result) => {
        if (controller.signal.aborted) return;
        setItems(
          kind === 'stocks'
            ? (result.stocks ?? []).map((item) => ({ id: item.id, label: item.title }))
            : (result.questions ?? []).map((item) => ({ id: item.id, label: item.text ?? '' })),
        );
        setTotal(result.total);
        setError('');
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(applicationError(e.message));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, projectId, search, page, retry]);
  const candidates = items.filter((item) => !value.some((selected) => selected.id === item.id));
  const option = (item: RelationOption, checked: boolean) => (
    <label className="relation-option" key={item.id}>
      <input
        type="checkbox"
        value={item.id}
        checked={checked}
        disabled={disabled}
        onChange={() =>
          onChange(
            checked
              ? value.filter((entry) => entry.id !== item.id)
              : single
                ? [item]
                : [...value, item],
          )
        }
      />
      <span>{item.label}</span>
    </label>
  );
  return (
    <fieldset className="relation-picker" disabled={disabled || !projectId}>
      <legend>
        {t('relation.related', { label })}
        <span className="optional">
          {t(
            candidateFilter
              ? 'ui.app.optional'
              : single
                ? 'ui.relation_picker.optional_single_selection'
                : 'ui.relation_picker.optional_multiple_selections_allowed',
          )}
        </span>
      </legend>
      <div className="relation-selected">
        <p className="field-hint" aria-live="polite">
          {t('ui.relation_picker.selected')}
          {t('count.items', { count: value.length })}
        </p>
        {value.map((item) => option(item, true))}
      </div>
      <Filter>
        {collapsible ? (
          <summary id={`${id}-filter`}>{filterLabel}</summary>
        ) : (
          <label htmlFor={`${id}-search`}>{filterLabel}</label>
        )}
        <input
          id={`${id}-search`}
          type="search"
          aria-labelledby={collapsible ? `${id}-filter` : undefined}
          value={query}
          placeholder={
            kind === 'stocks'
              ? t('ui.relation_picker.search_article_titles_and_more')
              : t('ui.relation_picker.search_question_and_insight_text')
          }
          onInput={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            // 候補の絞り込みで関連編集フォームを送信しない。
            if (candidateFilter && event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
            }
          }}
        />
        <div
          className="relation-options"
          key={candidateFilter ? `${page}:${search}` : undefined}
          aria-busy={loading}
        >
          {loading ? (
            <p className="field-hint">
              <LoaderCircle className="spin" size={16} aria-hidden="true" />
              {t('ui.relation_picker.loading')}
            </p>
          ) : items.length ? (
            candidateFilter && !candidates.length ? (
              <p className="field-hint">{t('relation.page_selected')}</p>
            ) : (
              candidates.map((item) => option(item, false))
            )
          ) : (
            !error && (
              <p className="field-hint">
                {search
                  ? t('ui.relation_picker.no_matching_options_try_another_search')
                  : t('ui.relation_picker.no_value_available_to_link', { value0: label })}
              </p>
            )
          )}
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
            <button
              type="button"
              className="button text-button"
              onClick={() => setRetry((current) => current + 1)}
            >
              {t('ui.app.reload')}
            </button>
          </p>
        )}
        {total > 24 && (
          <div
            className="question-stock-pages"
            aria-label={t('ui.relation_picker.value_option_pages', { value0: label })}
          >
            <button
              type="button"
              className="button secondary"
              disabled={loading || page === 1}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              {t('ui.app.previous')}
            </button>
            <span>
              {page} / {Math.ceil(total / 24)}
            </span>
            <button
              type="button"
              className="button secondary"
              disabled={loading || page * 24 >= total}
              onClick={() => setPage((current) => current + 1)}
            >
              {t('ui.app.next')}
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </Filter>
    </fieldset>
  );
}
