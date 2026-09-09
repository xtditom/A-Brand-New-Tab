import type { Profile } from '../services/schema';
import { useNow } from '../services/time';

export function Clock({ profile }: { profile: Profile }) {
  const now = new Date(useNow(profile.clock.seconds ? 1000 : 60000));
  const { clock, greeting } = profile;
  const h = now.getHours();
  const salutation = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const time = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    ...(clock.seconds ? { second: '2-digit' as const } : {}),
    hour12: clock.hour12,
  }).formatToParts(now);
  const fullTime = time.map((p) => p.value).join('');
  return (
    <div class="clock-section">
      {clock.date && (
        <p class="date-label">
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      )}
      {clock.visible &&
        (clock.style === 'digital' ? (
          <div
            class={`digital-clock ${clock.seconds ? 'with-seconds' : ''}`}
            role="img"
            aria-label={fullTime}
          >
            {time.map((part, i) => (
              <span
                key={i}
                class={
                  part.type === 'dayPeriod'
                    ? 'day-period'
                    : part.type === 'literal'
                      ? 'clock-separator'
                      : ''
                }
                aria-hidden="true"
              >
                {part.value}
              </span>
            ))}
          </div>
        ) : (
          <svg class="analog-clock" viewBox="0 0 200 200" role="img" aria-label={fullTime}>
            <circle
              cx="100"
              cy="100"
              r="94"
              fill="none"
              stroke="currentColor"
              stroke-opacity=".15"
            />
            {Array.from({ length: 12 }, (_, i) => (
              <line
                key={i}
                x1="100"
                y1="14"
                x2="100"
                y2={i % 3 === 0 ? 26 : 20}
                stroke="currentColor"
                stroke-opacity={i % 3 === 0 ? '.8' : '.3'}
                stroke-width="2"
                transform={`rotate(${i * 30} 100 100)`}
              />
            ))}
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="52"
              stroke="currentColor"
              stroke-width="5"
              stroke-linecap="round"
              transform={`rotate(${h * 30 + now.getMinutes() / 2} 100 100)`}
            />
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="29"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              transform={`rotate(${now.getMinutes() * 6} 100 100)`}
            />
            {clock.seconds && (
              <line
                x1="100"
                y1="112"
                x2="100"
                y2="24"
                stroke="var(--accent)"
                stroke-width="1"
                transform={`rotate(${now.getSeconds() * 6} 100 100)`}
              />
            )}
            <circle cx="100" cy="100" r="4" fill="var(--accent)" />
          </svg>
        ))}
      {greeting.visible && (
        <h1 class="greeting">
          {greeting.message || `${salutation}${greeting.name ? `, ${greeting.name}` : ''}.`}
          <span class="greeting-subtitle">A little space. A fresh start.</span>
        </h1>
      )}
    </div>
  );
}
