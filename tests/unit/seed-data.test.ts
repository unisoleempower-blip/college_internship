import { describe, expect, it } from 'vitest';
import {
  SEED_COLLEGES,
  SEED_STAFF,
  SEED_STREAMS,
  SEED_STUDENTS,
  buildEntriesForProgressProfile,
} from '../../supabase/seed-data';

describe('Seed data invariants', () => {
  it('includes Sarkaghat + 2 colleges, 1 admin, 2 mentors, 2 coordinators, and 5 Sarkaghat streams', () => {
    expect(SEED_COLLEGES).toHaveLength(3);
    expect(SEED_COLLEGES[0].code).toBe('RTGDC-SKG');
    expect(SEED_STREAMS.map((s) => s.name)).toEqual([
      'B.Com',
      'BCA',
      'B.Sc. Non-Medical',
      'B.Sc. Medical',
      'BBA',
    ]);
    expect(SEED_STAFF.filter((s) => s.role === 'admin')).toHaveLength(1);
    expect(SEED_STAFF.filter((s) => s.role === 'mentor')).toHaveLength(2);
    expect(SEED_STAFF.filter((s) => s.role === 'coordinator')).toHaveLength(2);
    expect(SEED_STUDENTS.length).toBeGreaterThanOrEqual(12);
  });

  it('includes varied student progress profiles', () => {
    const profiles = new Set(SEED_STUDENTS.map((s) => s.progressProfile));
    expect(profiles).toEqual(new Set(['complete', 'on_track', 'at_risk', 'behind']));
  });

  it('generates 120 coordinator-verified hours for complete students (30 theory, 60 practical, 30 field)', () => {
    const entries = buildEntriesForProgressProfile('complete');
    const verified = entries.filter((e) => e.status === 'coordinator_verified');
    const sumByType = (type: string) =>
      verified.filter((e) => e.activity_type === type).reduce((acc, e) => acc + e.hours, 0);

    expect(sumByType('theory')).toBe(30);
    expect(sumByType('practical')).toBe(60);
    expect(sumByType('field_work')).toBe(30);
  });
});
