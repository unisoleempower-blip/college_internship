import type { ReportChapter } from '@/types/database';

export interface DefaultChapterSpec {
  sort_order: number;
  chapter_key: string;
  title: string;
  placeholder: string;
  minWords: number;
}

export const DEFAULT_REPORT_CHAPTERS: DefaultChapterSpec[] = [
  {
    sort_order: 1,
    chapter_key: 'title_page',
    title: 'Title Page',
    placeholder: 'Report title, student details, course, college, university, mentor & coordinator.',
    minWords: 10,
  },
  {
    sort_order: 2,
    chapter_key: 'certificate',
    title: 'Certificate',
    placeholder: 'Completion certificate text from UNISOLE, countersigned by the college coordinator.',
    minWords: 15,
  },
  {
    sort_order: 3,
    chapter_key: 'declaration',
    title: 'Declaration',
    placeholder: 'I hereby declare that this internship report is my own original work...',
    minWords: 15,
  },
  {
    sort_order: 4,
    chapter_key: 'acknowledgement',
    title: 'Acknowledgement',
    placeholder: 'Express gratitude to your college, coordinator, UNISOLE mentor, and peers.',
    minWords: 20,
  },
  {
    sort_order: 5,
    chapter_key: 'table_of_contents',
    title: 'Table of Contents',
    placeholder: 'Auto-generated from chapters during PDF and DOCX export.',
    minWords: 0,
  },
  {
    sort_order: 6,
    chapter_key: 'ch1_introduction',
    title: 'Chapter 1: Introduction',
    placeholder: 'Objectives of the internship, domain overview, and UNISOLE Skill AI Labs profile.',
    minWords: 50,
  },
  {
    sort_order: 7,
    chapter_key: 'ch2_learning_plan',
    title: 'Chapter 2: Learning Plan & Activities',
    placeholder:
      'Add your commentary around the locked week-wise activity table and hours summary.',
    minWords: 40,
  },
  {
    sort_order: 8,
    chapter_key: 'ch3_project_work',
    title: 'Chapter 3: Project or Practical Work',
    placeholder: 'Problem statement, approach, tools used, results, and captioned screenshots.',
    minWords: 60,
  },
  {
    sort_order: 9,
    chapter_key: 'ch4_learning_outcomes',
    title: 'Chapter 4: Learning Outcomes',
    placeholder: 'Technical and professional skills gained, challenges faced, and how you solved them.',
    minWords: 40,
  },
  {
    sort_order: 10,
    chapter_key: 'ch5_conclusion',
    title: 'Chapter 5: Conclusion',
    placeholder: 'Summary of internship, career usefulness, and suggestions for future batches.',
    minWords: 30,
  },
  {
    sort_order: 11,
    chapter_key: 'references',
    title: 'References',
    placeholder: 'Books, documentation, research papers, and tools referenced.',
    minWords: 10,
  },
  {
    sort_order: 12,
    chapter_key: 'appendix',
    title: 'Appendix',
    placeholder: 'Auto-attached logbook copy, field-work record, certificates, and evidence.',
    minWords: 0,
  },
];

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function buildDefaultChaptersForStudent(
  studentId: string,
  approved: boolean
): ReportChapter[] {
  const now = '2026-11-15T10:00:00.000Z';
  return DEFAULT_REPORT_CHAPTERS.map((spec) => {
    const content = approved
      ? `${spec.title} — Completed and verified as part of the NEP 2020 Skill & AI Internship with UNISOLE Skill AI Labs. ${spec.placeholder}`
      : spec.placeholder;
    return {
      id: `chap-${studentId}-${spec.chapter_key}`,
      student_id: studentId,
      chapter_key: spec.chapter_key,
      title: spec.title,
      sort_order: spec.sort_order,
      content,
      word_count: countWords(content),
      status: approved ? 'approved' : 'draft',
      mentor_comments: approved ? 'Approved for final export.' : null,
      version: 1,
      created_at: now,
      updated_at: now,
    };
  });
}

