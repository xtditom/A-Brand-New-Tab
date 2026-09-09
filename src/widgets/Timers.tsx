import { useEffect } from 'preact/hooks';
import type { Profile, TimerState } from '../services/schema';
import { updateProfile } from '../services/store';
import { formatDuration, timerValue, useNow } from '../services/time';
import { Icon } from '../components/Icon';

function TimerControls({
  timer,
  onChange,
}: {
  timer: TimerState;
  onChange: (timer: TimerState) => void;
}) {
  const now = useNow(timer.startedAt === null ? 60000 : 1000);
  const value = timerValue(timer, now);
  const finished = timer.mode === 'countdown' && value === 0;
  useEffect(() => {
    if (timer.startedAt !== null && (finished || value >= 86400000))
      onChange({ ...timer, startedAt: null, remaining: value });
  }, [finished, value >= 86400000, timer.startedAt]);
  return (
    <>
      <div
        class={`timer-display ${finished ? 'timer-finished' : ''}`}
        role="timer"
        aria-label={`${timer.mode === 'stopwatch' ? 'Elapsed' : 'Remaining'} time`}
      >
        {formatDuration(value)}
      </div>
      <p class="widget-caption timer-status" role="status">
        {finished
          ? 'Time’s up. Take a breath.'
          : timer.startedAt
            ? 'One moment at a time.'
            : 'Ready when you are.'}
      </p>
      <div class="timer-actions">
        <button
          class="button primary"
          onClick={() =>
            onChange(
              timer.startedAt !== null
                ? { ...timer, remaining: timerValue(timer), startedAt: null }
                : {
                    ...timer,
                    remaining: finished ? timer.duration * 1000 : timer.remaining,
                    startedAt: Date.now(),
                  },
            )
          }
        >
          <Icon name={timer.startedAt !== null ? 'pause' : 'play'} size={16} />
          {timer.startedAt !== null ? 'Pause' : finished ? 'Start again' : 'Start'}
        </button>
        <button
          class="icon-button"
          aria-label="Reset timer"
          onClick={() =>
            onChange({
              ...timer,
              startedAt: null,
              remaining: timer.mode === 'stopwatch' ? 0 : timer.duration * 1000,
            })
          }
        >
          <Icon name="reset" size={18} />
        </button>
      </div>
    </>
  );
}
export function Pomodoro({ profile }: { profile: Profile }) {
  const pomo = profile.pomodoro;
  const changePhase = (phase: 'focus' | 'break') =>
    updateProfile(profile.id, (p) => ({
      ...p,
      pomodoro: {
        ...p.pomodoro,
        phase,
        timer: {
          mode: 'countdown',
          duration: phase === 'focus' ? p.pomodoro.minutes * 60 : 300,
          remaining: phase === 'focus' ? p.pomodoro.minutes * 60000 : 300000,
          startedAt: null,
        },
      },
    }));
  return (
    <div class="timer-widget">
      <div class="segmented">
        {(['focus', 'break'] as const).map((phase) => (
          <button
            key={phase}
            aria-pressed={pomo.phase === phase}
            onClick={() => changePhase(phase)}
          >
            {phase === 'focus' ? 'Focus' : 'Short break'}
          </button>
        ))}
      </div>
      <TimerControls
        timer={pomo.timer}
        onChange={(timer) =>
          updateProfile(profile.id, (p) => ({ ...p, pomodoro: { ...p.pomodoro, timer } }))
        }
      />
      <label class="compact-field">
        Focus length{' '}
        <select
          aria-label="Focus length"
          value={pomo.minutes}
          disabled={pomo.timer.startedAt !== null}
          onChange={(e) => {
            const minutes = Number(e.currentTarget.value);
            updateProfile(profile.id, (p) => ({
              ...p,
              pomodoro: {
                ...p.pomodoro,
                minutes,
                timer:
                  p.pomodoro.phase === 'focus'
                    ? {
                        mode: 'countdown',
                        duration: minutes * 60,
                        remaining: minutes * 60000,
                        startedAt: null,
                      }
                    : p.pomodoro.timer,
              },
            }));
          }}
        >
          {[1, 15, 25, 45, 60, 90].map((v) => (
            <option value={v} key={v}>
              {v} min
            </option>
          ))}
          {![1, 15, 25, 45, 60, 90].includes(pomo.minutes) && (
            <option value={pomo.minutes}>{pomo.minutes} min</option>
          )}
        </select>
      </label>
      <p class="widget-caption tiny">No notifications while all tabs are closed.</p>
    </div>
  );
}
export function Timer({ profile }: { profile: Profile }) {
  const timer = profile.timer;
  return (
    <div class="timer-widget">
      <div class="segmented">
        {(['countdown', 'stopwatch'] as const).map((mode) => (
          <button
            key={mode}
            aria-pressed={timer.mode === mode}
            onClick={() =>
              updateProfile(profile.id, (p) => ({
                ...p,
                timer: {
                  ...p.timer,
                  mode,
                  startedAt: null,
                  remaining: mode === 'stopwatch' ? 0 : p.timer.duration * 1000,
                },
              }))
            }
          >
            {mode === 'countdown' ? 'Timer' : 'Stopwatch'}
          </button>
        ))}
      </div>
      <TimerControls
        timer={timer}
        onChange={(next) => updateProfile(profile.id, (p) => ({ ...p, timer: next }))}
      />
      {timer.mode === 'countdown' && (
        <label class="compact-field">
          Minutes{' '}
          <input
            aria-label="Timer minutes"
            type="number"
            min="1"
            max="1440"
            step="1"
            value={timer.duration / 60}
            disabled={timer.startedAt !== null}
            onChange={(e) => {
              const minutes = Number(e.currentTarget.value);
              if (Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440)
                updateProfile(profile.id, (p) => ({
                  ...p,
                  timer: { ...p.timer, duration: minutes * 60, remaining: minutes * 60000 },
                }));
            }}
          />
        </label>
      )}
    </div>
  );
}
