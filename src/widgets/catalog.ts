import type { WidgetId } from '../services/schema';
export const catalog: {
  id: WidgetId;
  name: string;
  description: string;
  icon: string;
  tag?: string;
}[] = [
  {
    id: 'focus',
    name: 'Daily focus',
    description: 'One thing that matters today.',
    icon: 'focus',
    tag: 'START HERE',
  },
  {
    id: 'habits',
    name: 'Habits',
    description: 'Small steps, on your schedule.',
    icon: 'check',
    tag: 'NEW',
  },
  { id: 'tasks', name: 'Tasks', description: 'A little less on your mind.', icon: 'tasks' },
  {
    id: 'notes',
    name: 'Quick notes',
    description: 'Catch a thought before it goes.',
    icon: 'notes',
  },
  {
    id: 'pomodoro',
    name: 'Focus timer',
    description: 'Find your rhythm. Take a break.',
    icon: 'clock',
  },
  {
    id: 'timer',
    name: 'Timer & stopwatch',
    description: 'Make a little time for anything.',
    icon: 'clock',
  },
  {
    id: 'calculator',
    name: 'Calculator',
    description: 'Quick answers, right here.',
    icon: 'calculator',
  },
  { id: 'calendar', name: 'Calendar', description: 'Your days, at a glance.', icon: 'calendar' },
  {
    id: 'world',
    name: 'World clocks',
    description: 'A little closer, across time zones.',
    icon: 'world',
  },
  {
    id: 'weather',
    name: 'Weather',
    description: 'Your forecast, with optional city or location setup.',
    icon: 'sun',
    tag: 'ONLINE · OPTIONAL',
  },
  {
    id: 'quote',
    name: 'A moment of perspective',
    description: 'A quiet thought for each day.',
    icon: 'quote',
  },
];
