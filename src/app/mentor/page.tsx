import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth/session';
import { getPlatformState, listStudentsForActor } from '@/lib/demo/platform-store';
import { computeStudentHours } from '@/lib/hours/engine';
import { AppHeader } from '@/components/layout/app-header';
import { MentorDashboardClient } from '@/components/mentor/mentor-dashboard-client';

export default async function MentorDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect('/login');
  if (ctx.profile.role !== 'mentor' && ctx.profile.role !== 'admin') redirect('/dashboard');

  const state = getPlatformState();
  const students = listStudentsForActor({
    userId: ctx.userId,
    role: ctx.profile.role,
    collegeId: ctx.profile.college_id,
  });

  const items = students.map((s) => {
    const entries = state.entries.filter((e) => e.student_id === s.id);
    const hours = computeStudentHours(entries);
    const targets = state.targets.find((t) => t.batch_id === s.batch_id);
    const chapters = state.chapters.filter((c) => c.student_id === s.id);
    const reportApproved = chapters.length > 0 && chapters.every((c) => c.status === 'approved');
    const pendingEntries = entries.filter((e) => e.status === 'submitted');

    return {
      id: s.id,
      name: s.name,
      roll_number: s.roll_number,
      class_name: s.class_name,
      verifiedHours: hours.total_mentor_verified,
      targetHours: targets?.total_hours ?? 120,
      reportApproved,
      pendingEntries,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader userName={ctx.profile.name} role={ctx.profile.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <MentorDashboardClient students={items} />
      </main>
    </div>
  );
}
