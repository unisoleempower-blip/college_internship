import { z } from 'zod';
import type {
  CompletionCheckResult,
  HourTarget,
  Student,
  StudentHoursSummary,
  TimeEntry,
} from '@/types/database';

export const timeEntrySchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    activity_type: z.enum(['theory', 'practical', 'field_work']),
    start_time: z
      .string()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid start time')
      .nullable()
      .optional(),
    end_time: z
      .string()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Invalid end time')
      .nullable()
      .optional(),
    hours: z.number().positive('Hours must be greater than 0').max(24).optional(),
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
    learning_outcome: z.string().trim().max(1000).default(''),
    location: z.string().trim().max(200).nullable().optional(),
    status: z.enum(['draft', 'submitted']).default('submitted'),
  })
  .refine(
    (data) => Boolean((data.start_time && data.end_time) || (data.hours && data.hours > 0)),
    { message: 'Provide either start/end time or hours.' }
  );

export type TimeEntryInput = z.infer<typeof timeEntrySchema>;

export function roundToNearest15Minutes(hours: number): number {
  const rounded = Math.round(hours * 4) / 4;
  return Math.max(0.25, Number(rounded.toFixed(2)));
}

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  return h * 60 + m;
}

export function computeHoursFromTimes(startTime: string, endTime: string): number {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (endMin <= startMin) {
    throw new Error('End time must be after start time.');
  }
  return roundToNearest15Minutes((endMin - startMin) / 60);
}

export function getTodayInIST(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function getIsoWeekBounds(dateStr: string): { weekStart: string; weekEnd: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(dt);
  mon.setUTCDate(dt.getUTCDate() + diffToMon);
  const sun = new Date(mon);
  sun.setUTCDate(mon.getUTCDate() + 6);
  return {
    weekStart: mon.toISOString().slice(0, 10),
    weekEnd: sun.toISOString().slice(0, 10),
  };
}

export function hasOverlappingTimes(
  candidate: { date: string; start_time?: string | null; end_time?: string | null; id?: string },
  existingEntries: Array<Pick<TimeEntry, 'id' | 'date' | 'start_time' | 'end_time' | 'status'>>
): boolean {
  if (!candidate.start_time || !candidate.end_time) return false;
  const cStart = parseTimeToMinutes(candidate.start_time);
  const cEnd = parseTimeToMinutes(candidate.end_time);

  return existingEntries.some((entry) => {
    if (candidate.id && entry.id === candidate.id) return false;
    if (entry.date !== candidate.date) return false;
    if (entry.status === 'returned') return false;
    if (!entry.start_time || !entry.end_time) return false;
    const eStart = parseTimeToMinutes(entry.start_time);
    const eEnd = parseTimeToMinutes(entry.end_time);
    return cStart < eEnd && cEnd > eStart;
  });
}

export interface EntryValidationResult {
  valid: boolean;
  hours: number;
  errors: string[];
}

export function validateTimeEntryRules(
  input: TimeEntryInput & { id?: string },
  existingEntries: TimeEntry[],
  targets: Pick<HourTarget, 'daily_cap_hours' | 'weekly_cap_hours'>,
  todayIST: string = getTodayInIST()
): EntryValidationResult {
  const errors: string[] = [];

  if (input.date > todayIST) {
    errors.push(`Future dates are not allowed (today in IST is ${todayIST}).`);
  }

  let hours = 0;
  try {
    if (input.start_time && input.end_time) {
      hours = computeHoursFromTimes(input.start_time, input.end_time);
    } else if (typeof input.hours === 'number') {
      hours = roundToNearest15Minutes(input.hours);
    } else {
      errors.push('Either start/end time or hours is required.');
    }
  } catch (err) {
    errors.push(err instanceof Error ? err.message : 'Invalid time range.');
  }

  if (hasOverlappingTimes(input, existingEntries)) {
    errors.push('Time range overlaps with an existing entry on the same date.');
  }

  const activeEntries = existingEntries.filter(
    (e) => e.id !== input.id && e.status !== 'returned'
  );

  const dayHours = activeEntries
    .filter((e) => e.date === input.date)
    .reduce((sum, e) => sum + Number(e.hours), 0);

  if (dayHours + hours > targets.daily_cap_hours) {
    errors.push(
      `Daily cap exceeded: ${dayHours + hours}h would exceed the ${targets.daily_cap_hours}h daily limit.`
    );
  }

  const { weekStart, weekEnd } = getIsoWeekBounds(input.date);
  const weekHours = activeEntries
    .filter((e) => e.date >= weekStart && e.date <= weekEnd)
    .reduce((sum, e) => sum + Number(e.hours), 0);

  if (weekHours + hours > targets.weekly_cap_hours) {
    errors.push(
      `Weekly cap exceeded: ${weekHours + hours}h would exceed the ${targets.weekly_cap_hours}h weekly limit.`
    );
  }

  return { valid: errors.length === 0, hours, errors };
}

export function computeStudentHours(entries: TimeEntry[]): StudentHoursSummary {
  const summary: StudentHoursSummary = {
    theory_logged: 0,
    theory_mentor_verified: 0,
    theory_coordinator_verified: 0,
    practical_logged: 0,
    practical_mentor_verified: 0,
    practical_coordinator_verified: 0,
    field_work_logged: 0,
    field_work_mentor_verified: 0,
    field_work_coordinator_verified: 0,
    total_logged: 0,
    total_mentor_verified: 0,
    total_coordinator_verified: 0,
  };

  for (const e of entries) {
    const h = Number(e.hours);
    const isLogged =
      e.status === 'submitted' ||
      e.status === 'mentor_verified' ||
      e.status === 'coordinator_verified';
    const isMentor = e.status === 'mentor_verified' || e.status === 'coordinator_verified';
    const isCoord = e.status === 'coordinator_verified';

    if (isLogged) {
      summary[`${e.activity_type}_logged`] += h;
      summary.total_logged += h;
    }
    if (isMentor) {
      summary[`${e.activity_type}_mentor_verified`] += h;
      summary.total_mentor_verified += h;
    }
    if (isCoord) {
      summary[`${e.activity_type}_coordinator_verified`] += h;
      summary.total_coordinator_verified += h;
    }
  }

  return summary;
}

export function checkStudentCompletion(
  hours: StudentHoursSummary,
  targets: HourTarget,
  student: Pick<Student, 'mentor_signoff_at' | 'coordinator_signoff_at'>,
  reportApproved: boolean
): CompletionCheckResult {
  const missing: string[] = [];

  if (hours.total_coordinator_verified < targets.total_hours) {
    missing.push(
      `Total verified hours (${hours.total_coordinator_verified}/${targets.total_hours})`
    );
  }
  if (hours.theory_coordinator_verified < targets.min_theory_hours) {
    missing.push(
      `Theory verified hours (${hours.theory_coordinator_verified}/${targets.min_theory_hours})`
    );
  }
  if (hours.practical_coordinator_verified < targets.min_practical_hours) {
    missing.push(
      `Practical verified hours (${hours.practical_coordinator_verified}/${targets.min_practical_hours})`
    );
  }
  if (hours.field_work_coordinator_verified < targets.min_field_hours) {
    missing.push(
      `Field work verified hours (${hours.field_work_coordinator_verified}/${targets.min_field_hours})`
    );
  }
  if (!reportApproved) {
    missing.push('Internship report not fully approved');
  }
  if (!student.mentor_signoff_at) {
    missing.push('Mentor sign-off pending');
  }
  if (!student.coordinator_signoff_at) {
    missing.push('Coordinator sign-off pending');
  }

  return {
    is_complete: missing.length === 0,
    missing_conditions: missing,
  };
}

export type PaceStatus = 'Complete' | 'On track' | 'At risk' | 'Behind';

export function computePaceStatus(
  verifiedHours: number,
  targetHours: number,
  startDate: string,
  endDate: string,
  todayIST: string = getTodayInIST()
): {
  weeksRemaining: number;
  hoursPerWeekNeeded: number;
  status: PaceStatus;
} {
  if (verifiedHours >= targetHours) {
    return { weeksRemaining: 0, hoursPerWeekNeeded: 0, status: 'Complete' };
  }

  const startMs = Date.parse(startDate);
  const endMs = Date.parse(endDate);
  const todayMs = Date.parse(todayIST);
  const msPerDay = 86_400_000;

  const daysRemaining = Math.max(1, Math.ceil((endMs - todayMs) / msPerDay));
  const weeksRemaining = Math.max(1, Math.ceil(daysRemaining / 7));
  const remainingHours = Math.max(0, targetHours - verifiedHours);
  const hoursPerWeekNeeded = Number((remainingHours / weeksRemaining).toFixed(1));

  const totalDuration = Math.max(1, endMs - startMs);
  const elapsedFraction = Math.min(1, Math.max(0, (todayMs - startMs) / totalDuration));
  const expectedHours = targetHours * elapsedFraction;

  let status: PaceStatus = 'On track';
  if (verifiedHours < expectedHours * 0.65) {
    status = 'Behind';
  } else if (verifiedHours < expectedHours * 0.9) {
    status = 'At risk';
  }

  return { weeksRemaining, hoursPerWeekNeeded, status };
}

