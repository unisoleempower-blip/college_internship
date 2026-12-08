import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth/session';
import { getPlatformState } from '@/lib/demo/platform-store';
import { computeStudentHours } from '@/lib/hours/engine';
import { AppHeader } from '@/components/layout/app-header';
import {
  AdminDashboardClient,
  type AdminStudentView,
} from '@/components/admin/admin-dashboard-client';

export default async function AdminDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect('/login');
  if (ctx.profile.role !== 'admin') redirect('/dashboard');

  const state = getPlatformState();
  const students: AdminStudentView[] = state.students.map((s) => {
    const entries = state.entries
      .filter((e) => e.student_id === s.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const hours = computeStudentHours(entries);
    const targets = state.targets.find((t) => t.batch_id === s.batch_id);
    const checklist = state.checklists
      .filter((c) => c.student_id === s.id)
      .sort((a, b) => a.item_number - b.item_number);
    const chapters = state.chapters.filter((c) => c.student_id === s.id);
    const reportApproved = chapters.length > 0 && chapters.every((c) => c.status === 'approved');

    return {
      id: s.id,
      collegeId: s.college_id ?? '',
      streamId: s.stream_id ?? null,
      name: s.name,
      rollNumber: s.roll_number,
      className: s.class_name,
      subject: s.subject,
      email: s.email,
      verifiedHours: hours.total_coordinator_verified,
      targetHours: targets?.total_hours ?? 120,
      reportApproved,
      entries,
      checklist,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader userName={ctx.profile.name} role={ctx.profile.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <AdminDashboardClient
          colleges={state.colleges}
          streams={state.streams}
          students={students}
        />
      </main>
    </div>
  );
}
