import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/auth/session';
import { getDemoAuthContextByEmail, isDemoMode } from '@/lib/demo/mode';
import {
  buildDemoProfileFromStudent,
  getPlatformState,
} from '@/lib/demo/platform-store';
import {
  getDemoBatchAndTargets,
  getDemoCollege,
} from '@/lib/demo/store';
import { generateLogbookLatex } from '@/lib/latex/logbook-template';
import { SEED_STUDENTS } from '../../../../../supabase/seed-data';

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
  const format = searchParams.get('format') === 'pdf' ? 'pdf' : 'tex';
  const inlinePreview = searchParams.get('inline') === '1';
  const requestedEmail = searchParams.get('studentEmail');

  let targetProfile = context.profile;
  let targetStudent = context.student;

  if (isDemoMode()) {
    const state = getPlatformState();
    if (requestedEmail && context.profile.role !== 'student') {
      const fromState = state.students.find(
        (s) => s.email.toLowerCase() === requestedEmail.toLowerCase()
      );
      if (fromState) {
        if (
          context.profile.role === 'coordinator' &&
          fromState.college_id !== context.profile.college_id
        ) {
          return NextResponse.json({ error: 'Forbidden: cross-college access denied' }, { status: 403 });
        }
        targetProfile = buildDemoProfileFromStudent(fromState);
        targetStudent = fromState;
      } else {
        const found = getDemoAuthContextByEmail(requestedEmail);
        if (!found || !found.student) {
          return NextResponse.json({ error: 'Student not found' }, { status: 404 });
        }
        if (
          context.profile.role === 'coordinator' &&
          found.profile.college_id !== context.profile.college_id
        ) {
          return NextResponse.json({ error: 'Forbidden: cross-college access denied' }, { status: 403 });
        }
        targetProfile = found.profile;
        targetStudent = found.student;
      }
    }

    if (!targetStudent) {
      const fallback = getDemoAuthContextByEmail(SEED_STUDENTS[0].email)!;
      targetProfile = fallback.profile;
      targetStudent = fallback.student!;
    }

    const college =
      state.colleges.find((c) => c.id === targetProfile.college_id) ??
      getDemoCollege(targetProfile.college_id);
    const batch =
      state.batches.find((b) => b.id === targetStudent!.batch_id) ??
      getDemoBatchAndTargets(targetStudent!.batch_id).batch;
    const targets =
      state.targets.find((t) => t.batch_id === batch.id) ??
      getDemoBatchAndTargets(targetStudent!.batch_id).targets;
    const entries = state.entries.filter((e) => e.student_id === targetStudent!.id);

    const latex = generateLogbookLatex({
      college,
      batch,
      targets,
      profile: targetProfile,
      student: targetStudent,
      mentorName: 'Ananya Verma (UNISOLE Mentor)',
      entries,
    });

    const safeRoll = targetStudent.roll_number.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (format === 'tex') {
      return new NextResponse(latex, {
        status: 200,
        headers: {
          'Content-Type': 'application/x-tex; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeRoll}_logbook.tex"`,
        },
      });
    }

    // Compile to PDF via tectonic
    const workDir = await mkdtemp(path.join(tmpdir(), 'unisole-latex-'));
    const texPath = path.join(workDir, 'logbook.tex');
    const pdfPath = path.join(workDir, 'logbook.pdf');

    try {
      await writeFile(texPath, latex, 'utf8');
      const logoSrc = path.join(process.cwd(), 'public', 'unisole-logo.png');
      await copyFile(logoSrc, path.join(workDir, 'unisole-logo.png')).catch(() => {});
      if (college.logo_url) {
        const collegeLogoSrc = path.join(
          process.cwd(),
          'public',
          college.logo_url.replace(/^\/+/, '')
        );
        await copyFile(collegeLogoSrc, path.join(workDir, 'college-logo.png')).catch(() => {});
      }
      await execFileAsync('tectonic', [texPath, '--outdir', workDir], { timeout: 30_000 });
      const pdfBuffer = await readFile(pdfPath);
      return new NextResponse(pdfBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `${inlinePreview ? 'inline' : 'attachment'}; filename="${safeRoll}_logbook.pdf"`,
        },
      });
    } catch (err) {
      return NextResponse.json(
        {
          error: 'PDF compilation failed. You can still download the .tex file.',
          details: err instanceof Error ? err.message : String(err),
        },
        { status: 500 }
      );
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  return NextResponse.json(
    { error: 'Supabase live export will be wired in Phase 5.' },
    { status: 501 }
  );
}
