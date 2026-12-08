import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  addEntryChecked,
  addStudentToCollegeByAdmin,
  getPlatformState,
  updateChecklistItemStatus,
} from '@/lib/demo/platform-store';
import { timeEntrySchema, validateTimeEntryRules } from '@/lib/hours/engine';
import type { ChecklistStatus, TimeEntry } from '@/types/database';

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as
    | {
        kind?: 'student';
        collegeId?: string;
        streamId?: string;
        full_name?: string;
        roll_number?: string;
        class_name?: string;
        subject?: string;
        email?: string;
        phone?: string;
      }
    | {
        kind: 'entry';
        studentId: string;
        date: string;
        activity_type: 'theory' | 'practical' | 'field_work';
        hours: number;
        title: string;
        description: string;
        learning_outcome?: string;
        status?: 'submitted' | 'draft';
      }
    | null;

  const actor = { userId: context.userId, role: 'admin' as const, collegeId: null };

  if (body?.kind === 'entry') {
    const parsed = timeEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid entry' },
        { status: 400 }
      );
    }

    const state = getPlatformState();
    const student = state.students.find((s) => s.id === body.studentId);
    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }
    const existing = state.entries.filter((e) => e.student_id === student.id);
    const targets = state.targets.find((t) => t.batch_id === student.batch_id) ?? state.targets[0];
    const validation = validateTimeEntryRules(parsed.data, existing, targets);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors[0] }, { status: 400 });
    }

    const now = new Date().toISOString();
    const entry: TimeEntry = {
      id: `admin-entry-${Date.now()}`,
      student_id: student.id,
      date: parsed.data.date,
      activity_type: parsed.data.activity_type,
      start_time: null,
      end_time: null,
      hours: validation.hours,
      title: parsed.data.title,
      description: parsed.data.description,
      learning_outcome: parsed.data.learning_outcome ?? '',
      location: null,
      status: 'coordinator_verified',
      return_reason: null,
      verified_by_mentor_id: context.userId,
      mentor_verified_at: now,
      verified_by_coordinator_id: context.userId,
      coordinator_verified_at: now,
      created_at: now,
      updated_at: now,
    };

    addEntryChecked(actor, student.id, entry);
    return NextResponse.json({ entry }, { status: 201 });
  }

  if (
    !body ||
    !body.collegeId ||
    !body.full_name ||
    !body.roll_number ||
    !body.class_name ||
    !body.subject ||
    !body.email
  ) {
    return NextResponse.json(
      { error: 'College, name, roll number, class, subject, and email are required.' },
      { status: 400 }
    );
  }

  try {
    const student = addStudentToCollegeByAdmin(actor, {
      collegeId: body.collegeId,
      streamId: body.streamId ?? null,
      full_name: body.full_name,
      roll_number: body.roll_number,
      class_name: body.class_name,
      subject: body.subject,
      email: body.email,
      phone: body.phone ?? '+919816000000',
    });
    return NextResponse.json({ student }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to add student';
    return NextResponse.json(
      { error: msg === 'DUPLICATE_ROLL_NUMBER' ? 'Roll number already exists in this college.' : msg },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin', 'coordinator', 'mentor']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    studentId?: string;
    itemNumber?: number;
    status?: ChecklistStatus;
    comments?: string;
  } | null;

  if (!body?.studentId || !body.itemNumber || !body.status) {
    return NextResponse.json(
      { error: 'studentId, itemNumber, and status are required' },
      { status: 400 }
    );
  }

  try {
    const item = updateChecklistItemStatus(
      {
        userId: context.userId,
        role: context.profile.role,
        collegeId: context.profile.college_id,
      },
      body.studentId,
      body.itemNumber,
      body.status,
      body.comments
    );
    return NextResponse.json({ item });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update checklist item';
    return NextResponse.json({ error: msg }, { status: msg.includes('FORBIDDEN') ? 403 : 400 });
  }
}
