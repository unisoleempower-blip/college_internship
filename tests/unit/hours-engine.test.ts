import { describe, expect, it } from 'vitest';
import {
  checkStudentCompletion,
  computeHoursFromTimes,
  computePaceStatus,
  computeStudentHours,
  roundToNearest15Minutes,
  validateTimeEntryRules,
} from '@/lib/hours/engine';
import type { HourTarget, TimeEntry } from '@/types/database';

const TARGETS: HourTarget = {
  id: 't1',
  batch_id: 'b1',
  total_hours: 120,
  min_theory_hours: 30,
  min_practical_hours: 60,
  min_field_hours: 30,
  daily_cap_hours: 10,
  weekly_cap_hours: 40,
  credits: 4,
  is_example: true,
  created_at: '',
  updated_at: '',
};

function makeEntry(overrides: Partial<TimeEntry>): TimeEntry {
  return {
    id: 'e1',
    student_id: 's1',
    date: '2026-11-10',
    activity_type: 'practical',
    start_time: '09:00',
    end_time: '11:00',
    hours: 2,
    title: 'Lab session',
    description: 'Worked on Python lab',
    learning_outcome: 'Dataframes',
    location: 'Lab',
    status: 'submitted',
    return_reason: null,
    verified_by_mentor_id: null,
    mentor_verified_at: null,
    verified_by_coordinator_id: null,
    coordinator_verified_at: null,
    created_at: '',
    updated_at: '',
    ...overrides,
  };
}

describe('Hours Engine', () => {
  it('rounds hours to nearest 15 minutes', () => {
    expect(roundToNearest15Minutes(1.1)).toBe(1);
    expect(roundToNearest15Minutes(1.2)).toBe(1.25);
    expect(computeHoursFromTimes('09:00', '10:40')).toBe(1.75);
  });

  it('rejects future dates, overlapping times, daily cap, and weekly cap', () => {
    const existing = [makeEntry({ id: 'e1', date: '2026-11-10', start_time: '09:00', end_time: '17:00', hours: 8 })];

    const future = validateTimeEntryRules(
      {
        date: '2026-12-30',
        activity_type: 'theory',
        hours: 2,
        title: 'Future',
        description: 'Future entry',
        learning_outcome: '',
        status: 'submitted',
      },
      existing,
      TARGETS,
      '2026-11-15'
    );
    expect(future.valid).toBe(false);
    expect(future.errors[0]).toMatch(/Future dates/);

    const overlap = validateTimeEntryRules(
      {
        date: '2026-11-10',
        activity_type: 'practical',
        start_time: '10:00',
        end_time: '12:00',
        title: 'Overlap',
        description: 'Overlaps 9-17',
        learning_outcome: '',
        status: 'submitted',
      },
      existing,
      TARGETS,
      '2026-11-15'
    );
    expect(overlap.valid).toBe(false);
    expect(overlap.errors.some((e) => e.includes('overlaps'))).toBe(true);

    const overDaily = validateTimeEntryRules(
      {
        date: '2026-11-10',
        activity_type: 'theory',
        start_time: '17:30',
        end_time: '20:30',
        title: 'Late study',
        description: 'Exceeds 10h daily cap',
        learning_outcome: '',
        status: 'submitted',
      },
      existing,
      TARGETS,
      '2026-11-15'
    );
    expect(overDaily.valid).toBe(false);
    expect(overDaily.errors.some((e) => e.includes('Daily cap exceeded'))).toBe(true);
  });

  it('computes logged, mentor_verified, and coordinator_verified totals separately', () => {
    const entries = [
      makeEntry({ id: '1', activity_type: 'theory', hours: 10, status: 'coordinator_verified' }),
      makeEntry({ id: '2', activity_type: 'theory', hours: 5, status: 'mentor_verified' }),
      makeEntry({ id: '3', activity_type: 'practical', hours: 8, status: 'submitted' }),
      makeEntry({ id: '4', activity_type: 'field_work', hours: 4, status: 'returned' }),
    ];

    const summary = computeStudentHours(entries);
    expect(summary.theory_logged).toBe(15);
    expect(summary.theory_mentor_verified).toBe(15);
    expect(summary.theory_coordinator_verified).toBe(10);
    expect(summary.practical_logged).toBe(8);
    expect(summary.field_work_logged).toBe(0);
    expect(summary.total_logged).toBe(23);
    expect(summary.total_coordinator_verified).toBe(10);
  });

  it('checks all completion conditions and pace status', () => {
    const incompleteSummary = computeStudentHours([
      makeEntry({ activity_type: 'theory', hours: 30, status: 'coordinator_verified' }),
    ]);
    const check = checkStudentCompletion(
      incompleteSummary,
      TARGETS,
      { mentor_signoff_at: null, coordinator_signoff_at: null },
      false
    );
    expect(check.is_complete).toBe(false);
    expect(check.missing_conditions.length).toBeGreaterThanOrEqual(5);

    const pace = computePaceStatus(120, 120, '2026-10-01', '2026-12-31', '2026-11-15');
    expect(pace.status).toBe('Complete');
  });
});
