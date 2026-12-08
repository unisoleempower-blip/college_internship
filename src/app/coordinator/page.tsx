import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth/session';
import {
  getPlatformState,
  listRegistrationsForActor,
  listStudentsForActor,
} from '@/lib/demo/platform-store';
import { computeStudentHours } from '@/lib/hours/engine';
import { AppHeader } from '@/components/layout/app-header';
import { CoordinatorDashboardClient } from '@/components/coordinator/coordinator-dashboard-client';

export default async function CoordinatorDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect('/login');
  if (ctx.profile.role !== 'coordinator' && ctx.profile.role !== 'admin') redirect('/dashboard');

  const actor = {
    userId: ctx.userId,
    role: ctx.profile.role,
    collegeId: ctx.profile.college_id,
  };

  const state = getPlatformState();
  const college =
    state.colleges.find((c) => c.id === ctx.profile.college_id) ?? state.colleges[0];
  const pendingRegistrations = listRegistrationsForActor(actor).filter(
    (r) => r.status === 'pending'
  );

  const students = listStudentsForActor(actor).map((s) => {
    const entries = state.entries.filter((e) => e.student_id === s.id);
    const hours = computeStudentHours(entries);
    const targets = state.targets.find((t) => t.batch_id === s.batch_id);
    const checklist = state.checklists.filter((c) => c.student_id === s.id);
    const report = state.collegeReports.find((r) => r.student_id === s.id);

    return {
      id: s.id,
      name: s.name,
      email: s.email,
      rollNumber: s.roll_number,
      className: s.class_name,
      subject: s.subject,
      verifiedHours: hours.total_coordinator_verified,
      loggedHours: hours.total_logged,
      targetHours: targets?.total_hours ?? 120,
      checklistApprovedCount: checklist.filter((c) => c.status === 'approved').length,
      decision: report?.decision ?? null,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader userName={ctx.profile.name} role={ctx.profile.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <CoordinatorDashboardClient
          collegeName={college.name}
          registrationCode={college.registration_code ?? 'UNI-SML1'}
          pendingRegistrations={pendingRegistrations}
          students={students}
        />
      </main>
    </div>
  );
}
