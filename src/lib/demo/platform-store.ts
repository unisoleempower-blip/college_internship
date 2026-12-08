import {
  SEED_COLLEGES,
  SEED_IDS,
  SEED_STREAMS,
  SEED_STUDENTS,
  buildEntriesForProgressProfile,
} from '../../../supabase/seed-data';
import { checkStudentCompletion, computeStudentHours } from '@/lib/hours/engine';
import { buildDefaultChaptersForStudent, countWords } from '@/lib/report/chapters';
import type {
  AuditLogEntry,
  Batch,
  CertificateRecord,
  ChecklistStatus,
  College,
  CollegeReport,
  CollegeReportDecision,
  CollegeRules,
  CollegeStream,
  DocumentChecklistItem,
  HourTarget,
  Profile,
  Registration,
  ReportChapter,
  ReportChapterStatus,
  Student,
  TimeEntry,
  UserRole,
} from '@/types/database';

export interface DemoActor {
  userId: string;
  role: UserRole;
  collegeId: string | null;
}

export const CHECKLIST_TEMPLATE: Array<{
  item_number: number;
  document_key: string;
  title: string;
  created_by_role: string;
  reviewed_by_role: string;
}> = [
  {
    item_number: 1,
    document_key: 'registration_declaration',
    title: 'Registration form and voluntary participation declaration',
    created_by_role: 'Student',
    reviewed_by_role: 'Coordinator',
  },
  {
    item_number: 2,
    document_key: 'logbook',
    title: 'Logbook',
    created_by_role: 'Student',
    reviewed_by_role: 'Mentor, then Coordinator',
  },
  {
    item_number: 3,
    document_key: 'field_work_record',
    title: 'Field-work record (with proof)',
    created_by_role: 'Student',
    reviewed_by_role: 'Mentor and Field Supervisor',
  },
  {
    item_number: 4,
    document_key: 'internship_report',
    title: 'Internship report',
    created_by_role: 'Student',
    reviewed_by_role: 'Mentor, then Coordinator',
  },
  {
    item_number: 5,
    document_key: 'college_report',
    title: 'College report',
    created_by_role: 'System + Mentor',
    reviewed_by_role: 'Coordinator',
  },
  {
    item_number: 6,
    document_key: 'hours_summary',
    title: 'Hours summary (theory, practical, field work)',
    created_by_role: 'System',
    reviewed_by_role: 'Mentor, then Coordinator',
  },
  {
    item_number: 7,
    document_key: 'assignments_projects',
    title: 'Assignment and project submissions',
    created_by_role: 'Student',
    reviewed_by_role: 'Mentor',
  },
  {
    item_number: 8,
    document_key: 'attendance_record',
    title: 'Attendance and session record',
    created_by_role: 'System',
    reviewed_by_role: 'Mentor',
  },
  {
    item_number: 9,
    document_key: 'viva_presentation',
    title: 'Final presentation and viva record',
    created_by_role: 'Coordinator / Committee',
    reviewed_by_role: 'College',
  },
  {
    item_number: 10,
    document_key: 'certificates',
    title: 'Completion certificate and hours certificate',
    created_by_role: 'System',
    reviewed_by_role: 'Admin (issue), Public QR',
  },
];

export interface PlatformState {
  colleges: College[];
  streams: CollegeStream[];
  batches: Batch[];
  targets: HourTarget[];
  registrations: Registration[];
  students: Array<Student & { name: string; email: string; phone: string }>;
  entries: TimeEntry[];
  checklists: DocumentChecklistItem[];
  chapters: ReportChapter[];
  collegeReports: CollegeReport[];
  certificates: CertificateRecord[];
  auditLog: AuditLogEntry[];
}

const globalForPlatform = globalThis as unknown as {
  __unisolePlatformStateV2?: PlatformState;
};

function createChecklistItems(
  studentId: string,
  collegeId: string,
  isComplete: boolean
): DocumentChecklistItem[] {
  const now = '2026-11-15T10:00:00.000Z';
  return CHECKLIST_TEMPLATE.map((item) => {
    let status: ChecklistStatus = 'not_started';
    if (item.item_number === 1) status = 'approved';
    else if (isComplete) status = 'approved';
    else if (item.item_number === 2 || item.item_number === 6) status = 'in_progress';

    return {
      id: `chk-${studentId}-${item.item_number}`,
      student_id: studentId,
      college_id: collegeId,
      item_number: item.item_number,
      document_key: item.document_key,
      title: item.title,
      created_by_role: item.created_by_role,
      reviewed_by_role: item.reviewed_by_role,
      status,
      version: 1,
      reviewer_id: null,
      comments: null,
      file_path: null,
      created_at: now,
      updated_at: now,
    };
  });
}

function initState(): PlatformState {
  if (globalForPlatform.__unisolePlatformStateV2) {
    return globalForPlatform.__unisolePlatformStateV2;
  }

  const now = '2026-11-15T10:00:00.000Z';

  const colleges: College[] = SEED_COLLEGES.map((c) => ({
    ...c,
    approval_document_path: null,
    custom_settings: {
      report_font: 'Times New Roman',
      report_font_size_pt: 12,
      report_line_spacing: 1.5,
      report_margins_in: { top: 1, right: 1, bottom: 1, left: 1.25 },
      logbook_extra_columns: [],
      logbook_header_note: 'NEP 2020 Undergraduate Internship Logbook & Report',
    },
    created_at: now,
    updated_at: now,
  }));

  const streams: CollegeStream[] = SEED_STREAMS.map((st) => ({
    ...st,
    created_at: now,
  }));

  const batches: Batch[] = [
    {
      id: SEED_IDS.batchSarkaghat,
      college_id: SEED_IDS.collegeSarkaghat,
      programme_id: SEED_IDS.programmeAi,
      name: 'Sarkaghat NEP 2020 Batch 2026',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: SEED_IDS.batchShimlaExample,
      college_id: SEED_IDS.collegeShimla,
      programme_id: SEED_IDS.programmeAi,
      name: 'Shimla Batch 2026-A (Example 120h Batch)',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: SEED_IDS.batchDharamshala,
      college_id: SEED_IDS.collegeDharamshala,
      programme_id: SEED_IDS.programmeAi,
      name: 'Dharamshala Batch 2026-A (150h)',
      start_date: '2026-10-01',
      end_date: '2027-01-15',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
  ];

  const targets: HourTarget[] = colleges.map((c, idx) => ({
    id: `target-${batches[idx].id}`,
    batch_id: batches[idx].id,
    total_hours: c.rules?.total_hours ?? 120,
    min_theory_hours: c.rules?.min_theory_hours ?? 30,
    min_practical_hours: c.rules?.min_practical_hours ?? 60,
    min_field_hours: c.rules?.min_field_hours ?? 30,
    daily_cap_hours: c.rules?.daily_cap_hours ?? 10,
    weekly_cap_hours: c.rules?.weekly_cap_hours ?? 40,
    credits: c.rules?.credits ?? 4,
    is_example: idx === 0,
    created_at: now,
    updated_at: now,
  }));

  const students: PlatformState['students'] = [];
  const entries: TimeEntry[] = [];
  const checklists: DocumentChecklistItem[] = [];
  const chapters: ReportChapter[] = [];
  const collegeReports: CollegeReport[] = [];
  const certificates: CertificateRecord[] = [];
  const registrations: Registration[] = [];

  for (const spec of SEED_STUDENTS) {
    const studentId = `student-${spec.rollNumber}`;
    const isComplete = spec.progressProfile === 'complete';

    students.push({
      id: studentId,
      profile_id: `demo-student-${spec.rollNumber}`,
      college_id: spec.collegeId,
      stream_id: spec.streamId ?? null,
      batch_id: spec.batchId,
      roll_number: spec.rollNumber,
      class_name: spec.className,
      subject: spec.subject,
      mentor_id: `demo-mentor-${spec.mentorEmail}`,
      registration_status: 'approved',
      mentor_signoff_at: isComplete ? now : null,
      coordinator_signoff_at: isComplete ? now : null,
      created_at: now,
      updated_at: now,
      name: spec.name,
      email: spec.email,
      phone: spec.phone,
    });

    registrations.push({
      id: `reg-${spec.rollNumber}`,
      college_id: spec.collegeId,
      profile_id: `demo-student-${spec.rollNumber}`,
      full_name: spec.name,
      roll_number: spec.rollNumber,
      class_year: spec.className,
      subject_stream: spec.subject,
      phone: spec.phone,
      email: spec.email,
      phone_verified_at: now,
      declaration_accepted: true,
      declaration_typed_name: spec.name,
      declaration_date: '2026-10-01',
      status: 'approved',
      decided_by: 'coordinator',
      decided_at: now,
      rejection_reason: null,
      assigned_batch_id: spec.batchId,
      assigned_mentor_id: `demo-mentor-${spec.mentorEmail}`,
      created_at: now,
      updated_at: now,
    });

    const studentEntries = buildEntriesForProgressProfile(spec.progressProfile).map((g, idx) => ({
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
      verified_by_coordinator_id: g.status === 'coordinator_verified' ? 'demo-coordinator' : null,
      coordinator_verified_at: g.status === 'coordinator_verified' ? now : null,
      created_at: now,
      updated_at: now,
    }));
    entries.push(...studentEntries);

    checklists.push(...createChecklistItems(studentId, spec.collegeId, isComplete));
    chapters.push(...buildDefaultChaptersForStudent(studentId, isComplete));

    collegeReports.push({
      id: `cr-${studentId}`,
      student_id: studentId,
      college_id: spec.collegeId,
      attendance_pct: isComplete ? 96 : spec.progressProfile === 'on_track' ? 88 : 68,
      assignment_summary: isComplete
        ? 'All practical assignments and final project submitted.'
        : 'Assignments in progress.',
      mentor_remark: isComplete
        ? 'Consistent, disciplined work throughout the internship.'
        : 'Needs to complete remaining sessions.',
      recommended_grade: isComplete ? 'A+' : spec.progressProfile === 'on_track' ? 'A' : 'B',
      decision: isComplete ? 'completed' : null,
      coordinator_remarks: isComplete ? 'Verified for NEP 2020 credit award.' : null,
      verification_code: `CR-${spec.rollNumber}`,
      generated_at: now,
      updated_at: now,
    });

    if (isComplete && spec.collegeId === SEED_IDS.collegeShimla) {
      const hrs = computeStudentHours(studentEntries);
      const col = colleges.find((c) => c.id === spec.collegeId)!;
      certificates.push({
        id: `cert-${studentId}`,
        student_id: studentId,
        college_id: spec.collegeId,
        type: 'completion_certificate',
        verification_code: `UNI-CERT-${spec.rollNumber}`,
        student_name: spec.name,
        college_name: col.name,
        programme_name: 'NEP 2020 Skill & AI Internship',
        start_date: '2026-10-01',
        end_date: '2026-12-31',
        theory_hours: hrs.theory_coordinator_verified,
        practical_hours: hrs.practical_coordinator_verified,
        field_work_hours: hrs.field_work_coordinator_verified,
        total_hours: hrs.total_coordinator_verified,
        issued_at: now,
        revoked_at: null,
        revocation_reason: null,
      });
    }
  }

  // Add one pending registration for Shimla so Coordinator has a pending item out of the box
  registrations.push({
    id: 'reg-GCS2499',
    college_id: SEED_IDS.collegeShimla,
    profile_id: null,
    full_name: 'Riya Thakur',
    roll_number: 'GCS2499',
    class_year: 'B.Sc. 3rd Year',
    subject_stream: 'Computer Science',
    phone: '+919816199999',
    email: 'riya.pending@unisole.in',
    phone_verified_at: now,
    declaration_accepted: true,
    declaration_typed_name: 'Riya Thakur',
    declaration_date: '2026-11-28',
    status: 'pending',
    decided_by: null,
    decided_at: null,
    rejection_reason: null,
    assigned_batch_id: null,
    assigned_mentor_id: null,
    created_at: now,
    updated_at: now,
  });

  const state: PlatformState = {
    colleges,
    streams,
    batches,
    targets,
    registrations,
    students,
    entries,
    checklists,
    chapters,
    collegeReports,
    certificates,
    auditLog: [],
  };

  globalForPlatform.__unisolePlatformStateV2 = state;
  return state;
}

export function getPlatformState(): PlatformState {
  return initState();
}

export function resetPlatformStateForTests(): void {
  globalForPlatform.__unisolePlatformStateV2 = undefined;
}

function assertCollegeAccess(actor: DemoActor, targetCollegeId: string | null | undefined): void {
  if (actor.role === 'admin') return;
  if (actor.role === 'coordinator' || actor.role === 'student') {
    if (!actor.collegeId || actor.collegeId !== targetCollegeId) {
      throw new Error('FORBIDDEN_CROSS_COLLEGE');
    }
  }
}

export function writeAuditLog(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  beforeState: Record<string, unknown> | null,
  afterState: Record<string, unknown> | null
): AuditLogEntry {
  const state = getPlatformState();
  const entry: AuditLogEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    before_state: beforeState,
    after_state: afterState,
    created_at: new Date().toISOString(),
  };
  state.auditLog.unshift(entry);
  return entry;
}

// ============================================================================
// COLLEGES & REGISTRATION CODES (ADMIN / COORDINATOR)
// ============================================================================

export function listCollegesForActor(actor: DemoActor): College[] {
  const state = getPlatformState();
  if (actor.role === 'admin' || actor.role === 'mentor') return state.colleges;
  return state.colleges.filter((c) => c.id === actor.collegeId);
}

export function createCollege(
  actor: DemoActor,
  input: {
    name: string;
    code: string;
    district: string;
    university: string;
    address: string;
    coordinator_name: string;
    coordinator_email: string;
    coordinator_phone: string;
    rules: CollegeRules;
  }
): College {
  if (actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const now = new Date().toISOString();
  const regCode = `UNI-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const college: College = {
    id: `col-${Date.now()}`,
    name: input.name,
    code: input.code,
    district: input.district,
    university: input.university,
    address: input.address,
    registration_code: regCode,
    code_active: true,
    approval_document_path: null,
    rules: input.rules,
    coordinator_name: input.coordinator_name,
    coordinator_email: input.coordinator_email,
    coordinator_phone: input.coordinator_phone,
    logo_url: null,
    custom_settings: {
      report_font: 'Times New Roman',
      report_font_size_pt: 12,
      report_line_spacing: 1.5,
      report_margins_in: { top: 1, right: 1, bottom: 1, left: 1.25 },
      logbook_extra_columns: [],
      logbook_header_note: '',
    },
    created_at: now,
    updated_at: now,
  };
  state.colleges.push(college);

  const batch: Batch = {
    id: `batch-${Date.now()}`,
    college_id: college.id,
    programme_id: SEED_IDS.programmeAi,
    name: `${input.code} Batch 2026`,
    start_date: '2026-10-01',
    end_date: '2026-12-31',
    status: 'active',
    created_at: now,
    updated_at: now,
  };
  state.batches.push(batch);
  state.targets.push({
    id: `target-${batch.id}`,
    batch_id: batch.id,
    total_hours: input.rules.total_hours,
    min_theory_hours: input.rules.min_theory_hours,
    min_practical_hours: input.rules.min_practical_hours,
    min_field_hours: input.rules.min_field_hours,
    daily_cap_hours: input.rules.daily_cap_hours,
    weekly_cap_hours: input.rules.weekly_cap_hours,
    credits: input.rules.credits,
    is_example: false,
    created_at: now,
    updated_at: now,
  });

  writeAuditLog(actor.userId, 'college_created', 'college', college.id, null, { name: college.name });
  return college;
}

export function regenerateCollegeCode(actor: DemoActor, collegeId: string, active?: boolean): College {
  const state = getPlatformState();
  const col = state.colleges.find((c) => c.id === collegeId);
  if (!col) throw new Error('NOT_FOUND');
  assertCollegeAccess(actor, col.id);
  if (actor.role !== 'admin' && actor.role !== 'coordinator') throw new Error('FORBIDDEN');

  const prev = { registration_code: col.registration_code, code_active: col.code_active };
  if (typeof active === 'boolean') {
    col.code_active = active;
  } else {
    col.registration_code = `UNI-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    col.code_active = true;
  }
  col.updated_at = new Date().toISOString();
  writeAuditLog(actor.userId, 'college_code_updated', 'college', col.id, prev, {
    registration_code: col.registration_code,
    code_active: col.code_active,
  });
  return col;
}

// ============================================================================
// REGISTRATIONS & APPROVALS
// ============================================================================

export function registerStudentWithCode(input: {
  registrationCode: string;
  full_name: string;
  roll_number: string;
  class_year: string;
  subject_stream: string;
  phone: string;
  email: string;
  declaration_accepted: boolean;
  declaration_typed_name: string;
  declaration_date: string;
}): Registration {
  const state = getPlatformState();
  const college = state.colleges.find(
    (c) => c.registration_code?.toUpperCase() === input.registrationCode.trim().toUpperCase()
  );
  if (!college || !college.code_active) {
    throw new Error('INVALID_OR_INACTIVE_CODE');
  }

  if (!input.declaration_accepted || !input.declaration_typed_name.trim()) {
    throw new Error('DECLARATION_REQUIRED');
  }

  const dup = state.registrations.find(
    (r) =>
      r.college_id === college.id &&
      r.roll_number.trim().toLowerCase() === input.roll_number.trim().toLowerCase() &&
      r.status !== 'rejected'
  );
  if (dup) {
    throw new Error(
      `DUPLICATE_ROLL_NUMBER:${college.coordinator_email ?? 'your college coordinator'}`
    );
  }

  const now = new Date().toISOString();
  const reg: Registration = {
    id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    college_id: college.id,
    profile_id: null,
    full_name: input.full_name.trim(),
    roll_number: input.roll_number.trim(),
    class_year: input.class_year.trim(),
    subject_stream: input.subject_stream.trim(),
    phone: input.phone.trim(),
    email: input.email.trim().toLowerCase(),
    phone_verified_at: now,
    declaration_accepted: true,
    declaration_typed_name: input.declaration_typed_name.trim(),
    declaration_date: input.declaration_date,
    status: 'pending',
    decided_by: null,
    decided_at: null,
    rejection_reason: null,
    assigned_batch_id: null,
    assigned_mentor_id: null,
    created_at: now,
    updated_at: now,
  };

  state.registrations.unshift(reg);
  return reg;
}

export function listRegistrationsForActor(actor: DemoActor): Registration[] {
  const state = getPlatformState();
  if (actor.role === 'admin') return state.registrations;
  if (actor.role === 'coordinator') {
    return state.registrations.filter((r) => r.college_id === actor.collegeId);
  }
  return [];
}

export function decideRegistration(
  actor: DemoActor,
  registrationId: string,
  decision: 'approved' | 'rejected',
  options?: { reason?: string; batchId?: string; mentorId?: string }
): { registration: Registration; student?: Student } {
  if (actor.role !== 'coordinator' && actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const reg = state.registrations.find((r) => r.id === registrationId);
  if (!reg) throw new Error('NOT_FOUND');
  assertCollegeAccess(actor, reg.college_id);

  const now = new Date().toISOString();
  const before = { status: reg.status };

  if (decision === 'rejected') {
    if (!options?.reason?.trim()) throw new Error('REJECTION_REASON_REQUIRED');
    reg.status = 'rejected';
    reg.rejection_reason = options.reason.trim();
    reg.decided_by = actor.userId;
    reg.decided_at = now;
    reg.updated_at = now;
    writeAuditLog(actor.userId, 'registration_rejected', 'registration', reg.id, before, {
      status: 'rejected',
      reason: reg.rejection_reason,
    });
    return { registration: reg };
  }

  const defaultBatch =
    state.batches.find((b) => b.id === options?.batchId && b.college_id === reg.college_id) ??
    state.batches.find((b) => b.college_id === reg.college_id);

  if (!defaultBatch) throw new Error('NO_BATCH_FOR_COLLEGE');

  reg.status = 'approved';
  reg.decided_by = actor.userId;
  reg.decided_at = now;
  reg.assigned_batch_id = defaultBatch.id;
  reg.assigned_mentor_id = options?.mentorId ?? 'demo-mentor-mentor.1@unisole.in';
  reg.updated_at = now;

  const studentId = `student-${reg.roll_number}`;
  let student = state.students.find((s) => s.id === studentId && s.college_id === reg.college_id);
  if (!student) {
    student = {
      id: studentId,
      profile_id: reg.profile_id ?? `demo-student-${reg.roll_number}`,
      college_id: reg.college_id,
      batch_id: defaultBatch.id,
      roll_number: reg.roll_number,
      class_name: reg.class_year,
      subject: reg.subject_stream,
      mentor_id: reg.assigned_mentor_id,
      registration_status: 'approved',
      mentor_signoff_at: null,
      coordinator_signoff_at: null,
      created_at: now,
      updated_at: now,
      name: reg.full_name,
      email: reg.email,
      phone: reg.phone,
    };
    state.students.push(student);
    state.checklists.push(...createChecklistItems(student.id, reg.college_id, false));
    state.chapters.push(...buildDefaultChaptersForStudent(student.id, false));
    state.collegeReports.push({
      id: `cr-${student.id}`,
      student_id: student.id,
      college_id: reg.college_id,
      attendance_pct: 0,
      assignment_summary: 'Pending',
      mentor_remark: '',
      recommended_grade: '',
      decision: null,
      coordinator_remarks: null,
      verification_code: `CR-${reg.roll_number}`,
      generated_at: now,
      updated_at: now,
    });
  } else {
    student.registration_status = 'approved';
  }

  writeAuditLog(actor.userId, 'registration_approved', 'registration', reg.id, before, {
    status: 'approved',
    student_id: student.id,
  });

  return { registration: reg, student };
}

// ============================================================================
// TENANT-SCOPED QUERIES & VERIFICATION ACTIONS
// ============================================================================

export function listStudentsForActor(actor: DemoActor) {
  const state = getPlatformState();
  if (actor.role === 'admin') return state.students;
  if (actor.role === 'coordinator') {
    return state.students.filter((s) => s.college_id === actor.collegeId);
  }
  if (actor.role === 'mentor') {
    return state.students.filter((s) => s.mentor_id === actor.userId);
  }
  return state.students.filter((s) => s.profile_id === actor.userId);
}

export function getStudentForActor(actor: DemoActor, studentId: string) {
  const state = getPlatformState();
  const student = state.students.find((s) => s.id === studentId);
  if (!student) throw new Error('NOT_FOUND');
  if (actor.role === 'student' && student.profile_id !== actor.userId) {
    throw new Error('FORBIDDEN_CROSS_COLLEGE');
  }
  if (actor.role === 'mentor' && student.mentor_id !== actor.userId) {
    throw new Error('FORBIDDEN');
  }
  assertCollegeAccess(actor, student.college_id);
  return student;
}

export function getChecklistForStudent(actor: DemoActor, studentId: string): DocumentChecklistItem[] {
  const student = getStudentForActor(actor, studentId);
  const state = getPlatformState();
  return state.checklists
    .filter((c) => c.student_id === student.id)
    .sort((a, b) => a.item_number - b.item_number);
}

export function addEntryChecked(
  actor: DemoActor,
  studentId: string,
  entry: TimeEntry
): TimeEntry {
  const student = getStudentForActor(actor, studentId);
  if (student.registration_status !== 'approved') {
    throw new Error('REGISTRATION_NOT_APPROVED');
  }
  const state = getPlatformState();
  state.entries.unshift(entry);
  return entry;
}

export function editEntryChecked(
  actor: DemoActor,
  entryId: string,
  patch: Partial<Pick<TimeEntry, 'title' | 'description' | 'hours' | 'date' | 'activity_type'>>
): TimeEntry {
  const state = getPlatformState();
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) throw new Error('NOT_FOUND');
  getStudentForActor(actor, entry.student_id);

  const wasVerified =
    entry.status === 'mentor_verified' || entry.status === 'coordinator_verified';
  const before = { status: entry.status, hours: entry.hours, title: entry.title };

  Object.assign(entry, patch, { updated_at: new Date().toISOString() });

  if (wasVerified) {
    entry.status = 'submitted';
    entry.verified_by_mentor_id = null;
    entry.mentor_verified_at = null;
    entry.verified_by_coordinator_id = null;
    entry.coordinator_verified_at = null;
  }

  writeAuditLog(actor.userId, 'time_entry_edited', 'time_entry', entry.id, before, {
    status: entry.status,
    hours: entry.hours,
    title: entry.title,
  });

  return entry;
}

export function verifyOrReturnEntry(
  actor: DemoActor,
  entryId: string,
  action: 'verify' | 'return',
  reason?: string
): TimeEntry {
  if (actor.role !== 'mentor' && actor.role !== 'coordinator' && actor.role !== 'admin') {
    throw new Error('FORBIDDEN');
  }
  const state = getPlatformState();
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) throw new Error('NOT_FOUND');
  getStudentForActor(actor, entry.student_id);

  const now = new Date().toISOString();
  const before = { status: entry.status };

  if (action === 'return') {
    if (!reason?.trim()) throw new Error('RETURN_REASON_REQUIRED');
    entry.status = 'returned';
    entry.return_reason = reason.trim();
  } else if (actor.role === 'mentor') {
    entry.status = 'mentor_verified';
    entry.verified_by_mentor_id = actor.userId;
    entry.mentor_verified_at = now;
    entry.return_reason = null;
  } else {
    entry.status = 'coordinator_verified';
    entry.verified_by_coordinator_id = actor.userId;
    entry.coordinator_verified_at = now;
    entry.return_reason = null;
  }

  entry.updated_at = now;
  writeAuditLog(actor.userId, `time_entry_${action}`, 'time_entry', entry.id, before, {
    status: entry.status,
    reason: entry.return_reason,
  });
  return entry;
}

// ============================================================================
// REPORT CHAPTERS (12 CHAPTERS + MENTOR APPROVAL)
// ============================================================================

export function getChaptersForStudent(actor: DemoActor, studentId: string): ReportChapter[] {
  getStudentForActor(actor, studentId);
  const state = getPlatformState();
  return state.chapters
    .filter((c) => c.student_id === studentId)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function updateChapterContent(
  actor: DemoActor,
  studentId: string,
  chapterKey: string,
  content: string
): ReportChapter {
  if (actor.role !== 'student' && actor.role !== 'admin') throw new Error('FORBIDDEN');
  getStudentForActor(actor, studentId);
  const state = getPlatformState();
  const chapter = state.chapters.find(
    (c) => c.student_id === studentId && c.chapter_key === chapterKey
  );
  if (!chapter) throw new Error('NOT_FOUND');

  chapter.content = content;
  chapter.word_count = countWords(content);
  chapter.version += 1;
  chapter.status = 'draft';
  chapter.updated_at = new Date().toISOString();
  return chapter;
}

export function reviewAllChapters(
  actor: DemoActor,
  studentId: string,
  status: ReportChapterStatus,
  comments?: string
): ReportChapter[] {
  if (actor.role !== 'mentor' && actor.role !== 'coordinator' && actor.role !== 'admin') {
    throw new Error('FORBIDDEN');
  }
  getStudentForActor(actor, studentId);
  const state = getPlatformState();
  const list = state.chapters.filter((c) => c.student_id === studentId);
  const now = new Date().toISOString();
  for (const ch of list) {
    ch.status = status;
    if (comments !== undefined) ch.mentor_comments = comments;
    ch.updated_at = now;
  }

  // Update checklist item #4 (Internship report)
  const chk = state.checklists.find((c) => c.student_id === studentId && c.item_number === 4);
  if (chk) {
    chk.status = status === 'approved' ? 'approved' : status === 'changes_requested' ? 'returned' : 'under_review';
    chk.updated_at = now;
  }

  writeAuditLog(actor.userId, 'report_reviewed', 'report', studentId, null, { status, comments });
  return list;
}

// ============================================================================
// COLLEGE REPORT & CERTIFICATES
// ============================================================================

export function updateCollegeReportDecision(
  actor: DemoActor,
  studentId: string,
  input: {
    decision: CollegeReportDecision;
    coordinator_remarks?: string;
    mentor_remark?: string;
    recommended_grade?: string;
    attendance_pct?: number;
  }
): CollegeReport {
  if (actor.role !== 'coordinator' && actor.role !== 'admin') throw new Error('FORBIDDEN');
  const student = getStudentForActor(actor, studentId);
  const state = getPlatformState();
  const report = state.collegeReports.find((r) => r.student_id === studentId);
  if (!report) throw new Error('NOT_FOUND');

  const before = { decision: report.decision };
  report.decision = input.decision;
  if (input.coordinator_remarks !== undefined) report.coordinator_remarks = input.coordinator_remarks;
  if (input.mentor_remark !== undefined) report.mentor_remark = input.mentor_remark;
  if (input.recommended_grade !== undefined) report.recommended_grade = input.recommended_grade;
  if (typeof input.attendance_pct === 'number') report.attendance_pct = input.attendance_pct;
  report.updated_at = new Date().toISOString();

  if (input.decision === 'completed') {
    student.coordinator_signoff_at = report.updated_at;
  }

  writeAuditLog(actor.userId, 'college_report_decision', 'college_report', report.id, before, {
    decision: report.decision,
  });
  return report;
}

export function issueCertificateForStudent(
  actor: DemoActor,
  studentId: string,
  type: 'hours_certificate' | 'completion_certificate'
): CertificateRecord {
  if (actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const student = state.students.find((s) => s.id === studentId);
  if (!student) throw new Error('NOT_FOUND');

  const entries = state.entries.filter((e) => e.student_id === studentId);
  const hours = computeStudentHours(entries);
  const targets = state.targets.find((t) => t.batch_id === student.batch_id);
  const batch = state.batches.find((b) => b.id === student.batch_id);
  const college = state.colleges.find((c) => c.id === student.college_id);
  if (!targets || !batch || !college) throw new Error('CONFIG_MISSING');

  const studentChapters = state.chapters.filter((c) => c.student_id === studentId);
  const reportApproved =
    studentChapters.length > 0 && studentChapters.every((c) => c.status === 'approved');

  const completion = checkStudentCompletion(hours, targets, student, reportApproved);
  if (!completion.is_complete) {
    throw new Error(`COMPLETION_RULE_NOT_MET:${completion.missing_conditions.join(', ')}`);
  }

  const now = new Date().toISOString();
  const cert: CertificateRecord = {
    id: `cert-${Date.now()}`,
    student_id: studentId,
    college_id: college.id,
    type,
    verification_code: `UNI-${student.roll_number}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    student_name: student.name,
    college_name: college.name,
    programme_name: 'NEP 2020 Skill & AI Internship',
    start_date: batch.start_date,
    end_date: batch.end_date,
    theory_hours: hours.theory_coordinator_verified,
    practical_hours: hours.practical_coordinator_verified,
    field_work_hours: hours.field_work_coordinator_verified,
    total_hours: hours.total_coordinator_verified,
    issued_at: now,
    revoked_at: null,
    revocation_reason: null,
  };

  state.certificates.push(cert);
  writeAuditLog(actor.userId, 'certificate_issued', 'certificate', cert.id, null, {
    verification_code: cert.verification_code,
    student_id: studentId,
  });
  return cert;
}

export function revokeCertificate(
  actor: DemoActor,
  verificationCode: string,
  reason: string
): CertificateRecord {
  if (actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const cert = state.certificates.find((c) => c.verification_code === verificationCode);
  if (!cert) throw new Error('NOT_FOUND');
  cert.revoked_at = new Date().toISOString();
  cert.revocation_reason = reason;
  writeAuditLog(actor.userId, 'certificate_revoked', 'certificate', cert.id, null, {
    verification_code: verificationCode,
    reason,
  });
  return cert;
}

export function getPublicCertificateByCode(code: string) {
  const state = getPlatformState();
  const cert = state.certificates.find(
    (c) => c.verification_code.toUpperCase() === code.trim().toUpperCase()
  );
  if (!cert) return null;
  // Minimal public data only — NO email, NO phone, NO roll number
  return {
    verification_code: cert.verification_code,
    type: cert.type,
    student_name: cert.student_name,
    college_name: cert.college_name,
    programme_name: cert.programme_name,
    start_date: cert.start_date,
    end_date: cert.end_date,
    theory_hours: cert.theory_hours,
    practical_hours: cert.practical_hours,
    field_work_hours: cert.field_work_hours,
    total_hours: cert.total_hours,
    issued_at: cert.issued_at,
    revoked: Boolean(cert.revoked_at),
    revoked_at: cert.revoked_at,
  };
}

export function buildDemoProfileFromStudent(
  s: PlatformState['students'][number]
): Profile {
  return {
    id: s.profile_id,
    role: 'student',
    name: s.name,
    phone: s.phone,
    email: s.email,
    college_id: s.college_id ?? null,
    language_pref: 'en',
    onboarding_completed: true,
    created_at: s.created_at,
    updated_at: s.updated_at,
  };
}

export function addStreamToCollege(
  actor: DemoActor,
  input: { collegeId: string; name: string; code: string }
): CollegeStream {
  if (actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const college = state.colleges.find((c) => c.id === input.collegeId);
  if (!college) throw new Error('COLLEGE_NOT_FOUND');

  const dup = state.streams.find(
    (st) =>
      st.college_id === college.id &&
      st.name.trim().toLowerCase() === input.name.trim().toLowerCase()
  );
  if (dup) throw new Error('DUPLICATE_STREAM');

  const stream: CollegeStream = {
    id: `stream-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    college_id: college.id,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
    created_at: new Date().toISOString(),
  };
  state.streams.push(stream);
  return stream;
}

export function addStudentToCollegeByAdmin(
  actor: DemoActor,
  input: {
    collegeId: string;
    streamId?: string | null;
    full_name: string;
    roll_number: string;
    class_name: string;
    subject: string;
    email: string;
    phone: string;
  }
) {
  if (actor.role !== 'admin') throw new Error('FORBIDDEN');
  const state = getPlatformState();
  const college = state.colleges.find((c) => c.id === input.collegeId);
  if (!college) throw new Error('COLLEGE_NOT_FOUND');

  const dup = state.students.find(
    (s) =>
      s.college_id === college.id &&
      s.roll_number.trim().toLowerCase() === input.roll_number.trim().toLowerCase()
  );
  if (dup) throw new Error('DUPLICATE_ROLL_NUMBER');

  const batch = state.batches.find((b) => b.college_id === college.id);
  if (!batch) throw new Error('NO_BATCH_FOR_COLLEGE');

  const now = new Date().toISOString();
  const roll = input.roll_number.trim();
  const studentId = `student-${roll}-${Date.now().toString(36)}`;
  const profileId = `demo-student-${roll}`;

  const student: PlatformState['students'][number] = {
    id: studentId,
    profile_id: profileId,
    college_id: college.id,
    stream_id: input.streamId ?? null,
    batch_id: batch.id,
    roll_number: roll,
    class_name: input.class_name.trim(),
    subject: input.subject.trim(),
    mentor_id: 'demo-mentor-mentor.1@unisole.in',
    registration_status: 'approved',
    mentor_signoff_at: null,
    coordinator_signoff_at: null,
    created_at: now,
    updated_at: now,
    name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
  };

  state.students.unshift(student);
  state.checklists.push(...createChecklistItems(student.id, college.id, false));
  state.chapters.push(...buildDefaultChaptersForStudent(student.id, false));
  state.collegeReports.push({
    id: `cr-${student.id}`,
    student_id: student.id,
    college_id: college.id,
    attendance_pct: 0,
    assignment_summary: 'Pending',
    mentor_remark: '',
    recommended_grade: '',
    decision: null,
    coordinator_remarks: null,
    verification_code: `CR-${roll}`,
    generated_at: now,
    updated_at: now,
  });

  writeAuditLog(actor.userId, 'admin_added_student', 'student', student.id, null, {
    college_id: college.id,
    roll_number: roll,
  });

  return student;
}

export function updateChecklistItemStatus(
  actor: DemoActor,
  studentId: string,
  itemNumber: number,
  status: ChecklistStatus,
  comments?: string
): DocumentChecklistItem {
  if (actor.role === 'student') throw new Error('FORBIDDEN');
  getStudentForActor(actor, studentId);
  const state = getPlatformState();
  const item = state.checklists.find(
    (c) => c.student_id === studentId && c.item_number === itemNumber
  );
  if (!item) throw new Error('NOT_FOUND');

  const before = { status: item.status };
  item.status = status;
  if (comments !== undefined) item.comments = comments;
  item.reviewer_id = actor.userId;
  item.version += 1;
  item.updated_at = new Date().toISOString();

  writeAuditLog(actor.userId, 'checklist_item_updated', 'document_checklist_item', item.id, before, {
    status: item.status,
    item_number: itemNumber,
  });

  return item;
}

