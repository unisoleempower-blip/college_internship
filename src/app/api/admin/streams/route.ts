import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { addStreamToCollege } from '@/lib/demo/platform-store';

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    collegeId?: string;
    name?: string;
    code?: string;
  } | null;

  if (!body?.collegeId || !body.name || !body.code) {
    return NextResponse.json(
      { error: 'collegeId, stream name, and stream code are required.' },
      { status: 400 }
    );
  }

  try {
    const stream = addStreamToCollege(
      { userId: context.userId, role: 'admin', collegeId: null },
      { collegeId: body.collegeId, name: body.name, code: body.code }
    );
    return NextResponse.json({ stream }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to create stream';
    return NextResponse.json(
      { error: msg === 'DUPLICATE_STREAM' ? 'Stream already exists in this college.' : msg },
      { status: 400 }
    );
  }
}

