import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth/session';
import { isDemoMode } from '@/lib/demo/mode';
import { getPlatformState } from '@/lib/demo/platform-store';
import {
  getDemoBatchAndTargets,
  getDemoCollege,
} from '@/lib/demo/store';
import { AppHeader } from '@/components/layout/app-header';
import { StudentDashboardClient } from '@/components/student/student-dashboard-client';

export default async function StudentDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect('/login');
  if (ctx.profile.role !== 'student' && ctx.profile.role !== 'admin') redirect('/dashboard');

  if (!ctx.student) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AppHeader userName={ctx.profile.name} role={ctx.profile.role} />
        <main className="mx-auto max-w-6xl px-4 py-6 text-sm text-slate-600">
          No internship batch assigned yet. Contact your UNISOLE coordinator.
        </main>
      </div>
    );
  }

  const state = getPlatformState();
  const college =
    state.colleges.find((c) => c.id === ctx.profile.college_id) ??
    getDemoCollege(ctx.profile.college_id);
  const { batch, targets } = getDemoBatchAndTargets(ctx.student.batch_id);
  const initialEntries = isDemoMode()
    ? state.entries
        .filter((e) => e.student_id === ctx.student!.id)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const checklist = isDemoMode()
    ? state.checklists
        .filter((c) => c.student_id === ctx.student!.id)
        .sort((a, b) => a.item_number - b.item_number)
    : [];
  const certificate = isDemoMode()
    ? state.certificates.find((c) => c.student_id === ctx.student!.id && !c.revoked_at) ?? null
    : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader userName={ctx.profile.name} role={ctx.profile.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <StudentDashboardClient
          profile={ctx.profile}
          student={ctx.student}
          college={college}
          batch={batch}
          targets={targets}
          initialEntries={initialEntries}
          checklist={checklist}
          certificate={certificate}
        />
      </main>
    </div>
  );
}
