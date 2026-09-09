import { lazy, Suspense } from 'preact/compat';
import { useConnections } from '../services/network/connections';
import { useState, useCallback } from 'preact/hooks';
import { engines, type Profile } from '../services/schema';
import { updateProfile } from '../services/store';
import { Icon } from './Icon';

const Suggestions = lazy(() => import('./network/Suggestions'));

export function Search({ profile }: { profile: Profile }) {
  const [query, setQuery] = useState('');
  const { suggestions } = useConnections();
  const [focused, setFocused] = useState(false);
  const [titles, setTitles] = useState<string[]>([]);
  const [selected, setSelected] = useState(-1);
  const receive = useCallback((items: string[]) => {
    setTitles(items);
    setSelected(-1);
  }, []);
  const submit = (text: string) => {
    if (!text.trim()) return;
    setFocused(false);
    const url = engines[profile.search.engine].url + encodeURIComponent(text.trim());
    if (profile.search.newTab) window.open(url, '_blank', 'noopener,noreferrer');
    else window.location.assign(url);
  };
  return (
    <form
      class="search-bar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit(suggestions && focused && selected >= 0 ? titles[selected] : query);
      }}
    >
      <Icon name="search" size={21} />
      <label class="sr-only" for="main-search">
        Search the web
      </label>
      <input
        id="main-search"
        type="search"
        role={suggestions ? 'combobox' : undefined}
        aria-autocomplete={suggestions ? 'list' : undefined}
        aria-expanded={suggestions ? focused && titles.length > 0 : undefined}
        aria-controls={suggestions && focused && titles.length ? 'search-suggestions' : undefined}
        aria-activedescendant={
          suggestions && focused && selected >= 0 ? `suggestion-${selected}` : undefined
        }
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setTitles([]);
          setSelected(-1);
        }}
        onKeyDown={(event) => {
          if (!suggestions || !focused) return;
          if (event.key === 'Escape') {
            event.stopPropagation();
            setFocused(false);
            setTitles([]);
            setSelected(-1);
          }
          if (titles.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setSelected(
              (index) =>
                (index + (event.key === 'ArrowDown' ? 1 : -1) + titles.length) % titles.length,
            );
          }
        }}
        value={query}
        maxLength={2000}
        placeholder="Where would you like to go?"
        autoComplete="off"
        spellcheck={false}
        onInput={(e) => {
          setQuery(e.currentTarget.value);
          setTitles([]);
          setSelected(-1);
          setFocused(true);
        }}
      />
      <label class="sr-only" for="search-engine">
        Search engine
      </label>
      <select
        id="search-engine"
        aria-label="Search engine"
        value={profile.search.engine}
        onChange={(e) =>
          updateProfile(profile.id, (p) => ({
            ...p,
            search: { ...p.search, engine: e.currentTarget.value as Profile['search']['engine'] },
          }))
        }
      >
        {Object.entries(engines).map(([key, engine]) => (
          <option key={key} value={key}>
            {engine.name}
          </option>
        ))}
      </select>
      <button class="search-submit icon-button" aria-label="Submit search" type="submit">
        <Icon name="arrow" size={18} />
      </button>
      {suggestions && focused && query.trim().length >= 2 && (
        <Suspense fallback={null}>
          <Suggestions
            key={profile.id}
            query={query}
            onResults={receive}
            selected={selected}
            onSelect={submit}
          />
        </Suspense>
      )}
    </form>
  );
}
