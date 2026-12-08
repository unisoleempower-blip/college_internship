import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  listRegistrationsForActor,
  registerStudentWithCode,
} from '@/lib/demo/platform-store';

export async function GET() {
  const { context, errorResponse } = await requireApiRole(['coordinator', 'admin']);
  if (errorResponse) return errorResponse;

  const list = listRegistrationsForActor({
    userId: context.userId,
    role: context.profile.role,
    collegeId: context.profile.college_id,
  });

  return NextResponse.json({ registrations: list });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    registrationCode?: string;
    full_name?: string;
    roll_number?: string;
    class_year?: string;
    subject_stream?: string;
    phone?: string;
    email?: string;
    declaration_accepted?: boolean;
    declaration_typed_name?: string;
    declaration_date?: string;
  } | null;

  if (
    !body?.registrationCode ||
    !body.full_name ||
    !body.roll_number ||
    !body.class_year ||
    !body.subject_stream ||
    !body.phone ||
    !body.email ||
    !body.declaration_accepted ||
    !body.declaration_typed_name ||
    !body.declaration_date
  ) {
    return NextResponse.json(
      { error: 'All registration fields and voluntary participation declaration are required.' },
      { status: 400 }
    );
  }

  try {
    const registration = registerStudentWithCode({
      registrationCode: body.registrationCode,
      full_name: body.full_name,
      roll_number: body.roll_number,
      class_year: body.class_year,
      subject_stream: body.subject_stream,
      phone: body.phone,
      email: body.email,
      declaration_accepted: body.declaration_accepted,
      declaration_typed_name: body.declaration_typed_name,
      declaration_date: body.declaration_date,
    });
    return NextResponse.json({ registration }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Registration failed';
    if (msg === 'INVALID_OR_INACTIVE_CODE') {
      return NextResponse.json({ error: 'Invalid or disabled college registration code.' }, { status: 400 });
    }
    if (msg.startsWith('DUPLICATE_ROLL_NUMBER:')) {
      const contact = msg.split(':')[1];
      return NextResponse.json(
        { error: `This roll number is already registered for this college. Contact ${contact}.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

