import { useState } from 'preact/hooks';
import { calculate } from '../services/calculator';
import { Icon } from '../components/Icon';
export default function Calculator() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  return (
    <div class="calculator-widget">
      <p class="widget-caption">A little number crunching.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            setResult(String(calculate(expression)));
            setError('');
          } catch (e) {
            setError((e as Error).message);
            setResult('');
          }
        }}
      >
        <input
          aria-label="Calculation"
          placeholder="(24 + 18) × 2"
          maxLength={200}
          value={expression}
          onInput={(e) =>
            setExpression(
              e.currentTarget.value.replace(/×/g, '*').replace(/[÷]/g, '/').replace(/−/g, '-'),
            )
          }
        />
        <div class="calculation-result" aria-live="polite">
          {error ? <span class="field-error">{error}</span> : <output>{result || '—'}</output>}
        </div>
        <button class="button small" type="submit">
          Calculate <Icon name="arrow" size={16} />
        </button>
      </form>
      <p class="widget-caption tiny">+ − * / ( ) · % divides a value by 100</p>
    </div>
  );
}
