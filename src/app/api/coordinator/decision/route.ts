import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  getPlatformState,
  listStudentsForActor,
  updateCollegeReportDecision,
} from '@/lib/demo/platform-store';
import { generateBatchExcelBuffer } from '@/lib/report/college-report';
import type { CollegeReportDecision } from '@/types/database';

export async function GET(request: Request) {
  const { context, errorResponse } = await requireApiRole(['coordinator', 'admin']);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  if (searchParams.get('format') !== 'xlsx') {
    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
  }

  const actor = {
    userId: context.userId,
    role: context.profile.role,
    collegeId: context.profile.college_id,
  };

  const state = getPlatformState();
  const students = listStudentsForActor(actor);

  const payloads = students.map((s) => {
    const college = state.colleges.find((c) => c.id === s.college_id) ?? state.colleges[0];
    const batch = state.batches.find((b) => b.id === s.batch_id) ?? state.batches[0];
    const targets = state.targets.find((t) => t.batch_id === batch.id) ?? state.targets[0];
    const entries = state.entries.filter((e) => e.student_id === s.id);
    const chapters = state.chapters.filter((c) => c.student_id === s.id);
    const report = state.collegeReports.find((r) => r.student_id === s.id)!;

    return {
      college,
      batch,
      targets,
      studentName: s.name,
      rollNumber: s.roll_number,
      className: s.class_name,
      subject: s.subject,
      registrationStatus: s.registration_status ?? 'approved',
      entries,
      chapters,
      report,
    };
  });

  const buf = generateBatchExcelBuffer(payloads);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="college_batch_report.xlsx"',
    },
  });
}

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['coordinator', 'admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    studentId?: string;
    decision?: CollegeReportDecision;
    coordinator_remarks?: string;
  } | null;

  if (!body?.studentId || !body.decision) {
    return NextResponse.json({ error: 'studentId and decision are required' }, { status: 400 });
  }

  try {
    const report = updateCollegeReportDecision(
      {
        userId: context.userId,
        role: context.profile.role,
        collegeId: context.profile.college_id,
      },
      body.studentId,
      {
        decision: body.decision,
        coordinator_remarks: body.coordinator_remarks,
      }
    );
    return NextResponse.json({ report });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed';
    return NextResponse.json({ error: msg }, { status: msg.includes('FORBIDDEN') ? 403 : 400 });
  }
}

