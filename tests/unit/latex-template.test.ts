import { describe, expect, it } from 'vitest';
import { escapeLatex, generateLogbookLatex } from '@/lib/latex/logbook-template';
import { getDemoAuthContextByEmail } from '@/lib/demo/mode';
import { getDemoBatchAndTargets, getDemoCollege, getDemoEntriesForStudent } from '@/lib/demo/store';

describe('LaTeX Logbook Generator', () => {
  it('escapes reserved LaTeX characters safely', () => {
    expect(escapeLatex('AI & ML_100% $50 #1 {test}')).toBe(
      'AI \\& ML\\_100\\% \\$50 \\#1 \\{test\\}'
    );
  });

  it('generates a complete compilable LaTeX document for a seeded student', () => {
    const ctx = getDemoAuthContextByEmail('student1@unisole.in')!;
    const college = getDemoCollege(ctx.profile.college_id);
    const { batch, targets } = getDemoBatchAndTargets(ctx.student!.batch_id);
    const entries = getDemoEntriesForStudent(ctx.student!.id);

    const tex = generateLogbookLatex({
      college,
      batch,
      targets,
      profile: ctx.profile,
      student: ctx.student!,
      mentorName: 'Ananya Verma',
      entries,
    });

    expect(tex).toContain('\\documentclass[11pt,a4paper]{article}');
    expect(tex).toContain('unisole-logo.png');
    expect(tex).toContain('Aarav Sharma');
    expect(tex).toContain('GCS2401');
    expect(tex).toContain('Student and internship details');
    expect(tex).toContain('Hour distribution');
    expect(tex).toContain('Part A: Theory');
    expect(tex).toContain('Part B: Practical');
    expect(tex).toContain('Part C: Practical work / project');
    expect(tex).toContain('Weekly reflection');
    expect(tex).toContain('Final summary');
    expect(tex).toContain('Certification');
    expect(tex).toContain('Head of department / Principal (with seal)');
    expect(tex).toContain('\\end{document}');
  });
});

