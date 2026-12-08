import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  createCollege,
  listCollegesForActor,
  regenerateCollegeCode,
} from '@/lib/demo/platform-store';
import type { CollegeRules } from '@/types/database';

export async function GET() {
  const { context, errorResponse } = await requireApiRole(['admin', 'coordinator']);
  if (errorResponse) return errorResponse;

  const colleges = listCollegesForActor({
    userId: context.userId,
    role: context.profile.role,
    collegeId: context.profile.college_id,
  });
  return NextResponse.json({ colleges });
}

export async function POST(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    code?: string;
    district?: string;
    university?: string;
    address?: string;
    coordinator_name?: string;
    coordinator_email?: string;
    coordinator_phone?: string;
    rules?: CollegeRules;
  } | null;

  if (!body?.name || !body.code || !body.district || !body.university) {
    return NextResponse.json({ error: 'College name, code, district, and university are required' }, { status: 400 });
  }

  const college = createCollege(
    { userId: context.userId, role: 'admin', collegeId: null },
    {
      name: body.name,
      code: body.code,
      district: body.district,
      university: body.university,
      address: body.address ?? '',
      coordinator_name: body.coordinator_name ?? '',
      coordinator_email: body.coordinator_email ?? '',
      coordinator_phone: body.coordinator_phone ?? '',
      rules: body.rules ?? {
        duration_weeks: 12,
        credits: 4,
        total_hours: 120,
        min_theory_hours: 30,
        min_practical_hours: 60,
        min_field_hours: 30,
        daily_cap_hours: 10,
        weekly_cap_hours: 40,
      },
    }
  );

  return NextResponse.json({ college }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { context, errorResponse } = await requireApiRole(['admin', 'coordinator']);
  if (errorResponse) return errorResponse;

  const body = (await request.json().catch(() => null)) as {
    collegeId?: string;
    active?: boolean;
  } | null;

  if (!body?.collegeId) {
    return NextResponse.json({ error: 'collegeId is required' }, { status: 400 });
  }

  try {
    const college = regenerateCollegeCode(
      {
        userId: context.userId,
        role: context.profile.role,
        collegeId: context.profile.college_id,
      },
      body.collegeId,
      body.active
    );
    return NextResponse.json({ college });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed';
    return NextResponse.json({ error: msg }, { status: msg.includes('FORBIDDEN') ? 403 : 400 });
  }
}

