// Copyright 2026 Tauric Research
// SPDX-License-Identifier: Apache-2.0
/**
 * Dates, the same everywhere: a date is a UTC calendar day as YYYY-MM-DD. Every module that dates data
 * or decides which day it is uses these.
 */

/** What tells the time, so a run can be dated by a fixed clock. */
export type Clock = () => Date;

/** The system's clock. */
export const systemClock: Clock = () => new Date();

/** The UTC day of `instant`. */
export function dayOf(instant: Date): string {
  return instant.toISOString().slice(0, 10);
}

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * A calendar date with its weekday ("Thursday 2026-11-19"), so a model reads the weekday instead of working
 * it out (it gets weekdays wrong). Anything that is not a calendar date comes back as it is.
 */
export function withWeekday(date: string): string {
  if (!isCalendarDate(date)) return date;
  return `${WEEKDAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${date}`;
}

/** Whether `date` is a YYYY-MM-DD day on the calendar, not only shaped like one (2026-02-31 is not). */
export function isCalendarDate(date: string): boolean {
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`).getTime() : Number.NaN;
  return Number.isFinite(ms) && dayOf(new Date(ms)) === date;
}

/** `date` moved by `days` (back when negative). */
export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return dayOf(day);
}

/**
 * Whole days from `from` to `to`.
 *
 * @ensures sameDay: implies(from === to, result === 0 || Number.isNaN(result))
 */
export function daysBetween(from: string, to: string): number {
  return (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000;
}

/**
 * The earlier of two dates; the bound a caller gave never moves later.
 *
 * @ensures oneOf: result === a || result === b
 * @ensures present: (result === undefined) === (a === undefined && b === undefined)
 * @ensures notLater: (a === undefined || result !== undefined && result <= a) && (b === undefined || result !== undefined && result <= b)
 */
export function earlierDate(a: string | undefined, b: string | undefined): string | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return a <= b ? a : b;
}

/**
 * Milliseconds of an ISO date or instant (a date is its midnight, UTC).
 *
 * @ensures instant: implies(value.length !== 10, Object.is(result, new Date(value).getTime()))
 */
export function msOf(value: string): number {
  return new Date(value.length === 10 ? `${value}T00:00:00Z` : value).getTime();
}
