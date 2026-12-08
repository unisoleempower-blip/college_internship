import {
  SEED_COLLEGES,
  SEED_IDS,
  SEED_STUDENTS,
  buildEntriesForProgressProfile,
} from '../../../supabase/seed-data';
import type { Batch, College, HourTarget, TimeEntry } from '@/types/database';

const globalForDemo = globalThis as unknown as {
  __unisoleDemoEntriesV2?: Map<string, TimeEntry[]>;
};

function initDemoEntries(): Map<string, TimeEntry[]> {
  if (globalForDemo.__unisoleDemoEntriesV2) {
    return globalForDemo.__unisoleDemoEntriesV2;
  }

  const map = new Map<string, TimeEntry[]>();
  const now = '2026-11-15T10:00:00.000Z';

  for (const spec of SEED_STUDENTS) {
    const studentId = `student-${spec.rollNumber}`;
    const generated = buildEntriesForProgressProfile(spec.progressProfile).map((g, idx) => ({
      id: `demo-entry-${spec.rollNumber}-${idx + 1}`,
      student_id: studentId,
      date: g.date,
      activity_type: g.activity_type,
      start_time: '09:00',
      end_time: `${String(9 + Math.floor(g.hours)).padStart(2, '0')}:00`,
      hours: g.hours,
      title: g.title,
      description: g.description,
      learning_outcome: g.learning_outcome,
      location: spec.collegeId === SEED_IDS.collegeShimla ? 'Shimla' : 'Dharamshala',
      status: g.status,
      return_reason: null,
      verified_by_mentor_id:
        g.status === 'mentor_verified' || g.status === 'coordinator_verified'
          ? `demo-mentor-${spec.mentorEmail}`
          : null,
      mentor_verified_at:
        g.status === 'mentor_verified' || g.status === 'coordinator_verified' ? now : null,
      verified_by_coordinator_id:
        g.status === 'coordinator_verified' ? 'demo-coordinator' : null,
      coordinator_verified_at: g.status === 'coordinator_verified' ? now : null,
      created_at: now,
      updated_at: now,
    }));
    map.set(studentId, generated);
  }

  globalForDemo.__unisoleDemoEntriesV2 = map;
  return map;
}

export function getDemoEntriesForStudent(studentId: string): TimeEntry[] {
  const store = initDemoEntries();
  return [...(store.get(studentId) ?? [])].sort((a, b) => b.date.localeCompare(a.date));
}

export function addDemoEntryForStudent(studentId: string, entry: TimeEntry): TimeEntry {
  const store = initDemoEntries();
  const list = store.get(studentId) ?? [];
  list.unshift(entry);
  store.set(studentId, list);
  return entry;
}

export function deleteDemoEntryForStudent(studentId: string, entryId: string): boolean {
  const store = initDemoEntries();
  const list = store.get(studentId) ?? [];
  const next = list.filter((e) => e.id !== entryId);
  if (next.length === list.length) return false;
  store.set(studentId, next);
  return true;
}

export function getDemoCollege(collegeId: string | null): College {
  const found = SEED_COLLEGES.find((c) => c.id === collegeId) ?? SEED_COLLEGES[0];
  return {
    ...found,
    logo_url: null,
    custom_settings: {
      report_font: 'Times New Roman',
      report_font_size_pt: 12,
      report_line_spacing: 1.5,
      report_margins_in: { top: 1, right: 1, bottom: 1, left: 1.25 },
      logbook_extra_columns: [],
      logbook_header_note: 'NEP 2020 Undergraduate Internship Logbook & Report',
    },
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  };
}

export function getDemoBatchAndTargets(batchId: string): { batch: Batch; targets: HourTarget } {
  const isShimla = batchId === SEED_IDS.batchShimlaExample;
  return {
    batch: {
      id: batchId,
      college_id: isShimla ? SEED_IDS.collegeShimla : SEED_IDS.collegeDharamshala,
      programme_id: SEED_IDS.programmeAi,
      name: isShimla
        ? 'Shimla Batch 2026-A (Example 120h Batch)'
        : 'Dharamshala Batch 2026-A',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      status: 'active',
      created_at: '2026-10-01T00:00:00.000Z',
      updated_at: '2026-10-01T00:00:00.000Z',
    },
    targets: {
      id: `target-${batchId}`,
      batch_id: batchId,
      total_hours: 120,
      min_theory_hours: 30,
      min_practical_hours: 60,
      min_field_hours: 30,
      daily_cap_hours: 10,
      weekly_cap_hours: 40,
      credits: 4,
      is_example: isShimla,
      created_at: '2026-10-01T00:00:00.000Z',
      updated_at: '2026-10-01T00:00:00.000Z',
    },
  };
}

