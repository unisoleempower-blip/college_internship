import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { isDemoMode } from '@/lib/demo/mode';
import { deleteDemoEntryForStudent } from '@/lib/demo/store';
import { createClient } from '@/lib/supabase/server';

export async function DELETE(
  _request: Request,
  contextRoute: { params: Promise<{ id: string }> }
) {
  const { context, errorResponse } = await requireApiRole(['student', 'admin']);
  if (errorResponse) return errorResponse;

  const { id } = await contextRoute.params;

  if (isDemoMode()) {
    if (!context.student) {
      return NextResponse.json({ error: 'Student context missing' }, { status: 400 });
    }
    const deleted = deleteDemoEntryForStudent(context.student.id, id);
    if (!deleted) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  const supabase = await createClient();
  const { error } = await supabase.from('time_entries').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

