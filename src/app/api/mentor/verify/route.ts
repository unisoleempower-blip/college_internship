import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { reviewAllChapters, verifyOrReturnEntry } from '@/lib/demo/platform-store';

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['mentor', 'coordinator', 'admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    kind?: 'entry' | 'bulk_entries' | 'report';
    entryId?: string;
    entryIds?: string[];
    studentId?: string;
    action?: 'verify' | 'return' | 'approve' | 'changes_requested';
    reason?: string;
  } | null;

  const actor = {
    userId: context.userId,
    role: context.profile.role,
    collegeId: context.profile.college_id,
  };

  try {
    if (body?.kind === 'report' && body.studentId && body.action) {
      const status = body.action === 'approve' ? 'approved' : 'changes_requested';
      const chapters = reviewAllChapters(actor, body.studentId, status, body.reason);
      return NextResponse.json({ chapters });
    }

    if (body?.kind === 'bulk_entries' && Array.isArray(body.entryIds)) {
      const updated = body.entryIds.map((id) => verifyOrReturnEntry(actor, id, 'verify'));
      return NextResponse.json({ updated });
    }

    if (body?.entryId && (body.action === 'verify' || body.action === 'return')) {
      const entry = verifyOrReturnEntry(actor, body.entryId, body.action, body.reason);
      return NextResponse.json({ entry });
    }

    return NextResponse.json({ error: 'Invalid mentor action payload' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Action failed';
    return NextResponse.json({ error: msg }, { status: msg.includes('FORBIDDEN') ? 403 : 400 });
  }
}

