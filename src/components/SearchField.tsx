import { Search, X } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTrial } from '../features/trial/context';
import { t, useLanguage } from '../i18n/i18n';
export default function SearchField({
  label,
  placeholder,
  value,
  applied,
  onChange,
  onSearch,
  onClear,
}: {
  label: string;
  placeholder: string;
  value: string;
  applied: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  onClear: () => void;
}) {
  useLanguage();
  const trial = useTrial();
  const [composing, setComposing] = useState(false);
  const runSearch = useEffectEvent(onSearch);
  useEffect(() => {
    if (!trial || composing || value.trim() === applied) return;
    const timer = window.setTimeout(() => runSearch(), 300);
    return () => window.clearTimeout(timer);
  }, [trial, composing, value, applied]);
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      className="list-tools"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        if (!trial || !composing) onSearch();
      }}
    >
      <div className="search-field">
        <button type="submit" className="icon-button" aria-label={t('ui.search_field.search')}>
          <Search size={18} aria-hidden="true" />
        </button>
        <input
          ref={input}
          aria-label={label}
          placeholder={placeholder}
          value={value}
          maxLength={200}
          enterKeyHint="search"
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(event) => onChange(event.target.value)}
        />
        {(value || applied) && (
          <button
            type="button"
            className="icon-button"
            aria-label={t('ui.search_field.clear_search')}
            onClick={() => {
              setComposing(false);
              onClear();
              input.current?.focus();
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
}
