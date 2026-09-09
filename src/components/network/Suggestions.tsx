import { useEffect, useState } from 'preact/hooks';
import { suggest, clearSuggestions } from '../../services/network/suggestions';
export default function Suggestions({
  query,
  onResults,
  selected,
  onSelect,
}: {
  query: string;
  onResults: (titles: string[]) => void;
  selected: number;
  onSelect: (title: string) => void;
}) {
  const [titles, setTitles] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setTitles([]);
    onResults([]);
    setStatus('');
    const timeout = setTimeout(() => {
      void suggest(query, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setTitles(items);
            onResults(items);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setStatus('Suggestions unavailable. You can still search.');
        });
    }, 400);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, onResults]);
  useEffect(() => () => clearSuggestions(), []);
  if (!titles.length && !status) return null;
  return (
    <div class="suggestion-popover">
      <p class="provider-credit">Wikipedia topics · searched with your selected engine</p>
      <ul id="search-suggestions" role="listbox" aria-label="Wikipedia topics">
        {titles.map((title, index) => (
          <li
            key={title}
            id={`suggestion-${index}`}
            role="option"
            aria-selected={selected === index}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => onSelect(title)}
          >
            {title}
          </li>
        ))}
      </ul>
      {status && (
        <p class="provider-credit" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
