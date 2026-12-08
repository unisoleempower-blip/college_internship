import { beforeEach, describe, expect, it } from 'vitest';
import {
  addEntryChecked,
  addStudentToCollegeByAdmin,
  decideRegistration,
  editEntryChecked,
  getChecklistForStudent,
  getPlatformState,
  getPublicCertificateByCode,
  getStudentForActor,
  issueCertificateForStudent,
  listRegistrationsForActor,
  listStudentsForActor,
  registerStudentWithCode,
  resetPlatformStateForTests,
  updateChecklistItemStatus,
  updateCollegeReportDecision,
  verifyOrReturnEntry,
  type DemoActor,
} from '@/lib/demo/platform-store';
import { generateReportLatex } from '@/lib/latex/report-template';
import { generateCollegeReportLatex } from '@/lib/report/college-report';
import { SEED_IDS } from '../../supabase/seed-data';

const COORD_SHIMLA: DemoActor = {
  userId: 'coord-shimla',
  role: 'coordinator',
  collegeId: SEED_IDS.collegeShimla,
};

const ADMIN_ACTOR: DemoActor = {
  userId: 'admin-1',
  role: 'admin',
  collegeId: null,
};

describe('Build Prompt 2 — 7 Acceptance Tests', () => {
  beforeEach(() => {
    resetPlatformStateForTests();
  });

  it('1. Student registers with College A code, is approved, and sees all 10 checklist items', () => {
    const reg = registerStudentWithCode({
      registrationCode: 'UNI-SML1',
      full_name: 'Kavita Sharma',
      roll_number: 'GCS2455',
      class_year: 'B.Sc. 3rd Year',
      subject_stream: 'Computer Science',
      phone: '+919816155555',
      email: 'kavita@unisole.in',
      declaration_accepted: true,
      declaration_typed_name: 'Kavita Sharma',
      declaration_date: '2026-12-01',
    });

    expect(reg.status).toBe('pending');
    const approved = decideRegistration(COORD_SHIMLA, reg.id, 'approved');
    expect(approved.student).toBeDefined();

    const checklist = getChecklistForStudent(COORD_SHIMLA, approved.student!.id);
    expect(checklist).toHaveLength(10);
    expect(checklist[0].item_number).toBe(1);
    expect(checklist[9].item_number).toBe(10);
  });

  it('2. Coordinator of College A cannot read any record of College B', () => {
    const shimlaStudents = listStudentsForActor(COORD_SHIMLA);
    expect(shimlaStudents.every((s) => s.college_id === SEED_IDS.collegeShimla)).toBe(true);

    const dharamshalaStudent = getPlatformState().students.find(
      (s) => s.college_id === SEED_IDS.collegeDharamshala
    )!;

    expect(() => getStudentForActor(COORD_SHIMLA, dharamshalaStudent.id)).toThrow(
      'FORBIDDEN_CROSS_COLLEGE'
    );
    expect(() => getChecklistForStudent(COORD_SHIMLA, dharamshalaStudent.id)).toThrow(
      'FORBIDDEN_CROSS_COLLEGE'
    );

    const regs = listRegistrationsForActor(COORD_SHIMLA);
    expect(regs.every((r) => r.college_id === SEED_IDS.collegeShimla)).toBe(true);
  });

  it('3. Student cannot log hours before registration approval', () => {
    const state = getPlatformState();
    const pendingStudentId = 'student-PENDING-01';
    state.students.push({
      id: pendingStudentId,
      profile_id: 'demo-pending-01',
      college_id: SEED_IDS.collegeShimla,
      batch_id: SEED_IDS.batchShimlaExample,
      roll_number: 'GCS9999',
      class_name: 'B.Sc.',
      subject: 'CS',
      mentor_id: null,
      registration_status: 'pending',
      mentor_signoff_at: null,
      coordinator_signoff_at: null,
      created_at: '',
      updated_at: '',
      name: 'Pending Student',
      email: 'pending@unisole.in',
      phone: '+919816000999',
    });

    const actor: DemoActor = {
      userId: 'demo-pending-01',
      role: 'student',
      collegeId: SEED_IDS.collegeShimla,
    };

    expect(() =>
      addEntryChecked(actor, pendingStudentId, {
        id: 'e-unapproved',
        student_id: pendingStudentId,
        date: '2026-11-10',
        activity_type: 'theory',
        start_time: null,
        end_time: null,
        hours: 2,
        title: 'Blocked Entry',
        description: 'Should fail',
        learning_outcome: '',
        location: null,
        status: 'submitted',
        return_reason: null,
        verified_by_mentor_id: null,
        mentor_verified_at: null,
        verified_by_coordinator_id: null,
        coordinator_verified_at: null,
        created_at: '',
        updated_at: '',
      })
    ).toThrow('REGISTRATION_NOT_APPROVED');
  });

  it('4. Editing a verified logbook entry resets it to submitted and writes an audit entry', () => {
    const state = getPlatformState();
    const verifiedEntry = state.entries.find((e) => e.status === 'coordinator_verified')!;
    const student = state.students.find((s) => s.id === verifiedEntry.student_id)!;

    const updated = editEntryChecked(
      { userId: student.profile_id, role: 'student', collegeId: student.college_id ?? null },
      verifiedEntry.id,
      { title: 'Updated Session Title' }
    );

    expect(updated.status).toBe('submitted');
    expect(updated.verified_by_mentor_id).toBeNull();
    expect(updated.verified_by_coordinator_id).toBeNull();
    expect(state.auditLog[0].action).toBe('time_entry_edited');
    expect(state.auditLog[0].entity_id).toBe(verifiedEntry.id);
  });

  it('5. Report hours tables update automatically when hours are verified and cannot be edited by student', () => {
    const state = getPlatformState();
    const student = state.students.find((s) => s.roll_number === 'GCS2403')!; // on_track
    const submittedEntry = state.entries.find(
      (e) => e.student_id === student.id && e.status === 'submitted'
    )!;

    verifyOrReturnEntry(COORD_SHIMLA, submittedEntry.id, 'verify');

    const college = state.colleges.find((c) => c.id === student.college_id)!;
    const batch = state.batches.find((b) => b.id === student.batch_id)!;
    const targets = state.targets.find((t) => t.batch_id === batch.id)!;
    const chapters = state.chapters.filter((c) => c.student_id === student.id);
    const entries = state.entries.filter((e) => e.student_id === student.id);

    const latex = generateReportLatex({
      college,
      batch,
      targets,
      profile: {
        id: student.profile_id,
        role: 'student',
        name: student.name,
        phone: student.phone,
        email: student.email,
        college_id: student.college_id ?? null,
        language_pref: 'en',
        onboarding_completed: true,
        created_at: '',
        updated_at: '',
      },
      student,
      mentorName: 'Ananya Verma',
      entries,
      chapters,
    });

    expect(latex).toContain('System-Locked');
    // Practical coordinator-verified increased from 36 to 40, Total from 56 to 60
    expect(latex).toContain('Practical & 60 & 44 & 40 & 40');
    expect(latex).toContain('\\textbf{Total} & \\textbf{120} & \\textbf{79} & \\textbf{75} & \\textbf{60}');
  });

  it('6. College report generates with correct totals and coordinator completion decision', () => {
    const state = getPlatformState();
    const student = state.students.find((s) => s.roll_number === 'GCS2401')!;
    const updatedReport = updateCollegeReportDecision(COORD_SHIMLA, student.id, {
      decision: 'completed',
      coordinator_remarks: 'Approved for 4 NEP credits.',
    });

    expect(updatedReport.decision).toBe('completed');

    const latex = generateCollegeReportLatex({
      college: state.colleges[0],
      batch: state.batches[0],
      targets: state.targets[0],
      studentName: student.name,
      rollNumber: student.roll_number,
      className: student.class_name,
      subject: student.subject,
      registrationStatus: 'approved',
      entries: state.entries.filter((e) => e.student_id === student.id),
      chapters: state.chapters.filter((c) => c.student_id === student.id),
      report: updatedReport,
    });

    expect(latex).toContain('completed');
    expect(latex).toContain('120');
  });

  it('7. Certificates are issued only when completion rule is met and QR page shows minimal data', () => {
    const state = getPlatformState();
    const incompleteStudent = state.students.find((s) => s.roll_number === 'GCS2406')!;
    const completeStudent = state.students.find((s) => s.roll_number === 'GCS2401')!;

    expect(() =>
      issueCertificateForStudent(ADMIN_ACTOR, incompleteStudent.id, 'completion_certificate')
    ).toThrow('COMPLETION_RULE_NOT_MET');

    const cert = issueCertificateForStudent(
      ADMIN_ACTOR,
      completeStudent.id,
      'completion_certificate'
    );
    const pub = getPublicCertificateByCode(cert.verification_code);

    expect(pub).not.toBeNull();
    expect(pub?.student_name).toBe(completeStudent.name);
    expect(pub?.total_hours).toBe(120);
    // Minimal data only: no email or phone exposed
    expect((pub as Record<string, unknown>).email).toBeUndefined();
    expect((pub as Record<string, unknown>).phone).toBeUndefined();
  });

  it('8. Admin can add a student directly inside a college and maintain their 10-item checklist', () => {
    const student = addStudentToCollegeByAdmin(ADMIN_ACTOR, {
      collegeId: SEED_IDS.collegeShimla,
      full_name: 'Deepak Verma',
      roll_number: 'GCS2488',
      class_name: 'B.Sc. 3rd Year',
      subject: 'Computer Science',
      email: 'deepak@unisole.in',
      phone: '+919816188888',
    });

    const checklist = getChecklistForStudent(ADMIN_ACTOR, student.id);
    expect(checklist).toHaveLength(10);

    const updated = updateChecklistItemStatus(ADMIN_ACTOR, student.id, 2, 'approved', 'Logbook checked');
    expect(updated.status).toBe('approved');
  });
});
