import type { Habit } from '../../services/routines-schema';
import { dateLabel, weekday } from '../../services/dates';
import { habitDue, habitStats, recentDays } from '../../services/routines';
import { Icon } from '../../components/Icon';
export default function HabitCard({
  habit,
  today,
  onToggle,
  onEdit,
  onDelete,
}: {
  habit: Habit;
  today: string;
  onToggle: (date: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const stats = habitStats(habit, today);
  return (
    <section class="habit-card" aria-label={habit.name}>
      <div class="habit-heading">
        <h3>{habit.name}</h3>
        <button class="icon-button" aria-label={`Edit habit: ${habit.name}`} onClick={onEdit}>
          <Icon name="settings" size={14} />
        </button>
        <button class="icon-button" aria-label={`Delete habit: ${habit.name}`} onClick={onDelete}>
          <Icon name="close" size={14} />
        </button>
      </div>
      <p class="widget-caption">
        {stats.done} of {stats.total} scheduled days · {stats.streak}
        {stats.streak === 366 ? '+' : ''} day streak
      </p>
      <div class="habit-week" role="group" aria-label={`Last seven days for ${habit.name}`}>
        {recentDays(today).map((date) => {
          const due = habitDue(habit, date),
            done = habit.completed.includes(date);
          return (
            <button
              key={date}
              class={`habit-day ${date === today ? 'habit-today' : ''}`}
              disabled={!due}
              aria-pressed={done && due}
              aria-label={`${habit.name}, ${dateLabel(date)}${due ? '' : ', not scheduled'}`}
              onClick={() => onToggle(date)}
              title={dateLabel(date)}
            >
              <span aria-hidden="true">{['S', 'M', 'T', 'W', 'T', 'F', 'S'][weekday(date)]}</span>
              <span aria-hidden="true">
                {done && due ? <Icon name="check" size={15} /> : due ? '·' : '–'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
