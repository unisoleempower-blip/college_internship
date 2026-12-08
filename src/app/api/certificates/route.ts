import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  getPlatformState,
  issueCertificateForStudent,
  revokeCertificate,
} from '@/lib/demo/platform-store';

export async function GET() {
  const { context, errorResponse } = await requireApiRole(['admin', 'coordinator', 'student']);
  if (errorResponse) return errorResponse;

  const state = getPlatformState();
  let certs = state.certificates;
  if (context.profile.role === 'coordinator') {
    certs = certs.filter((c) => c.college_id === context.profile.college_id);
  } else if (context.profile.role === 'student') {
    certs = certs.filter((c) => c.student_id === context.student?.id);
  }
  return NextResponse.json({ certificates: certs });
}

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    studentId?: string;
    type?: 'hours_certificate' | 'completion_certificate';
  } | null;

  if (!body?.studentId) {
    return NextResponse.json({ error: 'studentId is required' }, { status: 400 });
  }

  try {
    const cert = issueCertificateForStudent(
      { userId: context.userId, role: 'admin', collegeId: null },
      body.studentId,
      body.type ?? 'completion_certificate'
    );
    return NextResponse.json({ certificate: cert }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to issue certificate';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    verificationCode?: string;
    reason?: string;
  } | null;

  if (!body?.verificationCode || !body.reason) {
    return NextResponse.json({ error: 'verificationCode and reason are required' }, { status: 400 });
  }

  try {
    const cert = revokeCertificate(
      { userId: context.userId, role: 'admin', collegeId: null },
      body.verificationCode,
      body.reason
    );
    return NextResponse.json({ certificate: cert });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to revoke';
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}

