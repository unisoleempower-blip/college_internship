import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getChaptersForStudent, updateChapterContent } from '@/lib/demo/platform-store';

export async function GET() {
  const { context, errorResponse } = await requireApiRole(['student', 'admin']);
  if (errorResponse) return errorResponse;
  if (!context.student) return NextResponse.json({ chapters: [] });

  const chapters = getChaptersForStudent(
    {
      userId: context.userId,
      role: context.profile.role,
      collegeId: context.profile.college_id,
    },
    context.student.id
  );
  return NextResponse.json({ chapters });
}

export async function PUT(request: Request) {
  const { context, errorResponse } = await requireApiRole(['student']);
  if (errorResponse) return errorResponse;
  if (!context.student) return NextResponse.json({ error: 'No student profile' }, { status: 400 });

  const body = (await request.json().catch(() => null)) as {
    chapter_key?: string;
    content?: string;
  } | null;

  if (!body?.chapter_key || typeof body.content !== 'string') {
    return NextResponse.json({ error: 'chapter_key and content are required' }, { status: 400 });
  }

  const chapter = updateChapterContent(
    {
      userId: context.userId,
      role: context.profile.role,
      collegeId: context.profile.college_id,
    },
    context.student.id,
    body.chapter_key,
    body.content
  );

  return NextResponse.json({ chapter });
}

