import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { decideRegistration } from '@/lib/demo/platform-store';

export async function PATCH(
  request: Request,
  routeCtx: { params: Promise<{ id: string }> }
) {
  const { context, errorResponse } = await requireApiRole(['coordinator', 'admin']);
  if (errorResponse) return errorResponse;

  const { id } = await routeCtx.params;
  const body = (await request.json().catch(() => null)) as {
    decision?: 'approved' | 'rejected';
    reason?: string;
  } | null;

  if (!body?.decision || (body.decision !== 'approved' && body.decision !== 'rejected')) {
    return NextResponse.json({ error: 'Invalid decision' }, { status: 400 });
  }

  try {
    const result = decideRegistration(
      {
        userId: context.userId,
        role: context.profile.role,
        collegeId: context.profile.college_id,
      },
      id,
      body.decision,
      { reason: body.reason }
    );
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed';
    const status = msg.includes('FORBIDDEN') ? 403 : msg === 'NOT_FOUND' ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

