import { z } from 'zod';
import { validDate } from './dates';
export const civilDateSchema = z
  .string()
  .refine(validDate, 'Use a valid date between years 0001 and 9999.');
const id = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/);
const unique = (values: string[]) => new Set(values).size === values.length;
export const repeatRules = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekdays: 'Weekdays',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
} as const;
export const eventSchema = z
  .object({
    id,
    date: civilDateSchema,
    text: z.string().min(1).max(120),
    repeat: z.enum(['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']).default('none'),
    until: civilDateSchema.nullable().default(null),
    skipped: z
      .array(civilDateSchema)
      .max(366)
      .refine(unique, 'Duplicate skipped date.')
      .default([]),
  })
  .refine(
    (event) => event.until === null || event.until >= event.date,
    'End date must be on or after the start date.',
  )
  .refine(
    (event) =>
      event.skipped.every((date) => date >= event.date && (!event.until || date <= event.until)),
    'Skipped dates must be within the series.',
  );
export const habitSchema = z
  .object({
    id,
    name: z.string().trim().min(1).max(60),
    start: civilDateSchema,
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1)
      .max(7)
      .refine((days) => new Set(days).size === days.length, 'Duplicate weekday.'),
    completed: z.array(civilDateSchema).max(366).refine(unique, 'Duplicate check-in.'),
  })
  .refine(
    (habit) => habit.completed.every((date) => date >= habit.start),
    'Check-ins cannot precede the habit start date.',
  );
export type CalendarEvent = z.infer<typeof eventSchema>;
export type Habit = z.infer<typeof habitSchema>;
