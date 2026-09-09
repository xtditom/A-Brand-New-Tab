import { useState } from 'preact/hooks';
import { engines, type Profile } from '../services/schema';
import { updateProfile } from '../services/store';
import { Icon } from './Icon';

export function Search({ profile }: { profile: Profile }) {
  const [query, setQuery] = useState('');
  return (
    <form
      class="search-bar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (!query.trim()) return;
        const url = engines[profile.search.engine].url + encodeURIComponent(query.trim());
        if (profile.search.newTab) window.open(url, '_blank', 'noopener,noreferrer');
        else window.location.assign(url);
      }}
    >
      <Icon name="search" size={21} />
      <label class="sr-only" for="main-search">
        Search the web
      </label>
      <input
        id="main-search"
        type="search"
        value={query}
        maxLength={2000}
        placeholder="Where would you like to go?"
        autoComplete="off"
        spellcheck={false}
        onInput={(e) => setQuery(e.currentTarget.value)}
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
    </form>
  );
}
