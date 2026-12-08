import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  computeStudentHours,
  timeEntrySchema,
  validateTimeEntryRules,
} from '@/lib/hours/engine';
import { isDemoMode } from '@/lib/demo/mode';
import {
  addEntryChecked,
  getPlatformState,
} from '@/lib/demo/platform-store';
import {
  getDemoBatchAndTargets,
} from '@/lib/demo/store';
import { createClient } from '@/lib/supabase/server';
import type { HourTarget, TimeEntry } from '@/types/database';

export async function GET() {
  const { context, errorResponse } = await requireApiRole(['student', 'admin']);
  if (errorResponse) return errorResponse;

  if (!context.student) {
    return NextResponse.json({ entries: [], summary: null });
  }

  if (isDemoMode()) {
    const state = getPlatformState();
    const entries = state.entries
      .filter((e) => e.student_id === context.student!.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const { batch, targets } = getDemoBatchAndTargets(context.student.batch_id);
    const summary = computeStudentHours(entries);
    return NextResponse.json({ entries, summary, batch, targets });
  }

  const supabase = await createClient();
  const [{ data: entries }, { data: batch }, { data: targets }] = await Promise.all([
    supabase
      .from('time_entries')
      .select('*')
      .eq('student_id', context.student.id)
      .order('date', { ascending: false }),
    supabase.from('batches').select('*').eq('id', context.student.batch_id).single(),
    supabase.from('hour_targets').select('*').eq('batch_id', context.student.batch_id).single(),
  ]);

  const list = (entries ?? []) as TimeEntry[];
  const summary = computeStudentHours(list);

  return NextResponse.json({ entries: list, summary, batch, targets });
}

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['student']);
  if (errorResponse) return errorResponse;

  if (!context.student) {
    return NextResponse.json({ error: 'Student profile not linked to a batch.' }, { status: 400 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = timeEntrySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid input', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (isDemoMode()) {
    const state = getPlatformState();
    const existing = state.entries.filter((e) => e.student_id === context.student!.id);
    const { targets } = getDemoBatchAndTargets(context.student.batch_id);
    const validation = validateTimeEntryRules(parsed.data, existing, targets);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors[0], errors: validation.errors }, { status: 400 });
    }

    const now = new Date().toISOString();
    const newEntry: TimeEntry = {
      id: `demo-entry-${Date.now()}`,
      student_id: context.student.id,
      date: parsed.data.date,
      activity_type: parsed.data.activity_type,
      start_time: parsed.data.start_time ?? null,
      end_time: parsed.data.end_time ?? null,
      hours: validation.hours,
      title: parsed.data.title,
      description: parsed.data.description,
      learning_outcome: parsed.data.learning_outcome ?? '',
      location: parsed.data.location ?? null,
      status: parsed.data.status,
      return_reason: null,
      verified_by_mentor_id: null,
      mentor_verified_at: null,
      verified_by_coordinator_id: null,
      coordinator_verified_at: null,
      created_at: now,
      updated_at: now,
    };

    try {
      addEntryChecked(
        {
          userId: context.userId,
          role: context.profile.role,
          collegeId: context.profile.college_id,
        },
        context.student.id,
        newEntry
      );
      return NextResponse.json({ entry: newEntry }, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cannot log entry';
      return NextResponse.json({ error: msg }, { status: 403 });
    }
  }

  const supabase = await createClient();
  const [{ data: existing }, { data: targets }] = await Promise.all([
    supabase.from('time_entries').select('*').eq('student_id', context.student.id),
    supabase.from('hour_targets').select('*').eq('batch_id', context.student.batch_id).single(),
  ]);

  if (!targets) {
    return NextResponse.json({ error: 'Batch hour targets not configured.' }, { status: 400 });
  }

  const validation = validateTimeEntryRules(
    parsed.data,
    (existing ?? []) as TimeEntry[],
    targets as HourTarget
  );

  if (!validation.valid) {
    return NextResponse.json({ error: validation.errors[0], errors: validation.errors }, { status: 400 });
  }

  const { data: created, error } = await supabase
    .from('time_entries')
    .insert({
      student_id: context.student.id,
      date: parsed.data.date,
      activity_type: parsed.data.activity_type,
      start_time: parsed.data.start_time ?? null,
      end_time: parsed.data.end_time ?? null,
      hours: validation.hours,
      title: parsed.data.title,
      description: parsed.data.description,
      learning_outcome: parsed.data.learning_outcome ?? '',
      location: parsed.data.location ?? null,
      status: parsed.data.status,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ entry: created }, { status: 201 });
}

