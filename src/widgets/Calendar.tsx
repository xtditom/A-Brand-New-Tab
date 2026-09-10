import { useState } from 'preact/hooks';
import type { Profile } from '../services/schema';
import { localDate, useNow } from '../services/time';
import { dateLabel } from '../services/dates';
import CalendarDays from './calendar/CalendarDays';
import EventForm from './calendar/EventForm';
import EventList from './calendar/EventList';
import '../styles/routines.css';
export default function Calendar({ profile }: { profile: Profile }) {
  const today = localDate(new Date(useNow()));
  const [selected, setSelected] = useState(today);
  return (
    <div class="calendar-widget">
      <CalendarDays
        selected={selected}
        today={today}
        events={profile.events}
        onSelect={setSelected}
      />
      <div class="event-heading">
        <span class="widget-caption">{dateLabel(selected)}</span>
        <button class="text-button" onClick={() => setSelected(today)}>
          Today
        </button>
      </div>
      <EventList profile={profile} selected={selected} key={selected} />
      <EventForm profile={profile} selected={selected} />
      <p class="widget-caption">Local, all-day events. No calendar account or notifications.</p>
    </div>
  );
}
