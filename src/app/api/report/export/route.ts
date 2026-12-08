import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import {
  buildDemoProfileFromStudent,
  getChaptersForStudent,
  getPlatformState,
  getStudentForActor,
} from '@/lib/demo/platform-store';
import { generateReportLatex } from '@/lib/latex/report-template';
import { generateReportDocxBuffer } from '@/lib/report/docx-export';

const execFileAsync = promisify(execFile);

export async function GET(request: Request) {
  const { context, errorResponse } = await requireApiRole([
    'student',
    'mentor',
    'coordinator',
    'admin',
  ]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const rawFormat = searchParams.get('format');
  const format = rawFormat === 'docx' ? 'docx' : rawFormat === 'tex' ? 'tex' : 'pdf';
  const inlinePreview = searchParams.get('inline') === '1';
  const studentId = searchParams.get('studentId') ?? context.student?.id;
  if (!studentId) {
    return NextResponse.json({ error: 'Student ID required' }, { status: 400 });
  }

  const actor = {
    userId: context.userId,
    role: context.profile.role,
    collegeId: context.profile.college_id,
  };

  let student;
  try {
    student = getStudentForActor(actor, studentId);
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const chapters = getChaptersForStudent(actor, student.id);
  const allApproved = chapters.length > 0 && chapters.every((c) => c.status === 'approved');
  if (!allApproved && context.profile.role === 'student') {
    return NextResponse.json(
      { error: 'Final report export is blocked until your mentor approves all chapters.' },
      { status: 403 }
    );
  }

  const state = getPlatformState();
  const college = state.colleges.find((c) => c.id === student.college_id) ?? state.colleges[0];
  const batch = state.batches.find((b) => b.id === student.batch_id) ?? state.batches[0];
  const targets = state.targets.find((t) => t.batch_id === batch.id) ?? state.targets[0];
  const entries = state.entries.filter((e) => e.student_id === student.id);

  const exportInput = {
    college,
    batch,
    targets,
    profile: buildDemoProfileFromStudent(student),
    student,
    mentorName: 'Ananya Verma (UNISOLE Mentor)',
    entries,
    chapters,
  };

  const safeRoll = student.roll_number.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (format === 'docx') {
    const buf = await generateReportDocxBuffer(exportInput);
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${safeRoll}_internship_report.docx"`,
      },
    });
  }

  const latex = generateReportLatex(exportInput);
  if (format === 'tex') {
    return new NextResponse(latex, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-tex; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeRoll}_internship_report.tex"`,
      },
    });
  }

  const workDir = await mkdtemp(path.join(tmpdir(), 'unisole-report-'));
  const texPath = path.join(workDir, 'report.tex');
  const pdfPath = path.join(workDir, 'report.pdf');

  try {
    await writeFile(texPath, latex, 'utf8');
    await copyFile(
      path.join(process.cwd(), 'public', 'unisole-logo.png'),
      path.join(workDir, 'unisole-logo.png')
    ).catch(() => {});
    if (college.logo_url) {
      await copyFile(
        path.join(process.cwd(), 'public', college.logo_url.replace(/^\/+/, '')),
        path.join(workDir, 'college-logo.png')
      ).catch(() => {});
    }
    await execFileAsync('tectonic', [texPath, '--outdir', workDir], { timeout: 30_000 });
    const pdfBuffer = await readFile(pdfPath);
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${inlinePreview ? 'inline' : 'attachment'}; filename="${safeRoll}_internship_report.pdf"`,
      },
    });
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

