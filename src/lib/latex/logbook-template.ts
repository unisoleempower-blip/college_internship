import { computeStudentHours, getIsoWeekBounds } from '@/lib/hours/engine';
import type { Batch, College, HourTarget, Profile, Student, TimeEntry } from '@/types/database';

export function escapeLatex(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

export interface LatexLogbookInput {
  college: College;
  batch: Batch;
  targets: HourTarget;
  profile: Profile;
  student: Student;
  mentorName: string;
  entries: TimeEntry[];
}

const DEFAULT_PART_A = [
  'Orientation and organisation overview',
  'Rules, safety and ethics',
  'Introduction to the field',
  'Basic concepts and terms',
  'Core concepts, part 1',
  'Core concepts, part 2',
  'Tools and software used',
  'Work processes and methods',
  'Case studies',
  'Revision and assessment',
];

const DEFAULT_PART_B = [
  'Setting up tools and workspace',
  'Demonstration by mentor',
  'Basic exercises, part 1',
  'Basic exercises, part 2',
  'Guided task 1',
  'Guided task 2',
  'Independent exercise',
  'Finding and fixing errors',
  'Small team task',
  'Practical assessment',
];

const DEFAULT_PART_C = [
  'Selecting the project problem',
  'Study and information collection',
  'Planning and design',
  'Project work, stage 1',
  'Project work, stage 2',
  'Project work, stage 3',
  'Testing and review',
  'Improvements from feedback',
  'Report writing',
  'Final presentation',
];

function buildPartRows(
  entries: TimeEntry[],
  defaults: string[],
  defaultHoursPerRow: number,
  detailField: 'learning_outcome' | 'description'
): string {
  const active = entries
    .filter((e) => e.status !== 'draft' && e.status !== 'returned')
    .sort((a, b) => a.date.localeCompare(b.date));

  const rowCount = Math.max(10, active.length);
  const rows: string[] = [];

  for (let i = 0; i < rowCount; i++) {
    const entry = active[i];
    if (entry) {
      const detail = escapeLatex(
        detailField === 'learning_outcome'
          ? entry.learning_outcome || entry.description
          : entry.description
      );
      const signStatus =
        entry.status === 'coordinator_verified' || entry.status === 'mentor_verified'
          ? 'Verified'
          : '';
      rows.push(
        `${i + 1} & ${escapeLatex(entry.date)} & ${escapeLatex(entry.title)} & ${entry.hours} & ${detail} & ${signStatus} \\\\ \\hline`
      );
    } else {
      const suggested = defaults[i] ?? '';
      rows.push(
        `${i + 1} & & ${escapeLatex(suggested)} & ${defaultHoursPerRow} & & \\\\ \\hline`
      );
    }
  }

  return rows.join('\n');
}

export function generateLogbookLatex(data: LatexLogbookInput): string {
  const { college, batch, targets, profile, student, mentorName, entries } = data;
  const hours = computeStudentHours(entries);

  const theoryEntries = entries.filter((e) => e.activity_type === 'theory');
  const practicalEntries = entries.filter((e) => e.activity_type === 'practical');
  const fieldEntries = entries.filter((e) => e.activity_type === 'field_work');

  const partARows = buildPartRows(
    theoryEntries,
    DEFAULT_PART_A,
    Math.max(1, Math.round(targets.min_theory_hours / 10)),
    'learning_outcome'
  );
  const partBRows = buildPartRows(
    practicalEntries,
    DEFAULT_PART_B,
    Math.max(1, Math.round(targets.min_practical_hours / 10)),
    'learning_outcome'
  );
  const partCRows = buildPartRows(
    fieldEntries,
    DEFAULT_PART_C,
    Math.max(1, Math.round(targets.min_field_hours / 10)),
    'description'
  );

  // Latest week summary for Weekly Reflection
  const sortedActive = entries
    .filter((e) => e.status !== 'draft' && e.status !== 'returned')
    .sort((a, b) => a.date.localeCompare(b.date));
  const latestEntry = sortedActive[sortedActive.length - 1];
  const latestWeek = latestEntry ? getIsoWeekBounds(latestEntry.date) : null;
  const weekLabel = latestWeek ? `${latestWeek.weekStart} to ${latestWeek.weekEnd}` : '';

  const certifiedHoursText =
    hours.total_coordinator_verified > 0
      ? `\\textbf{${hours.total_coordinator_verified}}`
      : '\\rule{1.8cm}{0.4pt}';

  return `\\documentclass[11pt,a4paper]{article}

\\usepackage[top=0.8in,right=0.8in,bottom=0.8in,left=0.8in,headheight=14pt]{geometry}
\\usepackage{mathptmx}
\\usepackage{setspace}
\\usepackage{graphicx}
\\usepackage{array}
\\usepackage{longtable}
\\usepackage{tabularx}
\\usepackage[table]{xcolor}
\\usepackage{fancyhdr}
\\usepackage{lastpage}
\\usepackage[hidelinks]{hyperref}

\\definecolor{HeaderBg}{HTML}{F1F5F9}
\\definecolor{BorderGray}{HTML}{CBD5E1}
\\definecolor{MutedText}{HTML}{475569}

\\arrayrulecolor{BorderGray}
\\renewcommand{\\arraystretch}{1.45}
\\setlength{\\tabcolsep}{6pt}
\\onehalfspacing

\\newcolumntype{L}[1]{>{\\raggedright\\arraybackslash}p{#1}}
\\newcolumntype{C}[1]{>{\\centering\\arraybackslash}p{#1}}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot[R]{\\footnotesize\\color{MutedText}Page \\thepage\\ of \\pageref{LastPage}}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\begin{document}
\\thispagestyle{plain}

% ============================================================================
% HEADER WITH COLLEGE & UNISOLE LOGOS
% ============================================================================
\\noindent
\\begin{minipage}[c]{0.62\\textwidth}
  \\IfFileExists{college-logo.png}{\\includegraphics[height=1.35cm,keepaspectratio]{college-logo.png}}{\\textbf{${escapeLatex(college.name)}}}
\\end{minipage}%
\\hfill
\\begin{minipage}[c]{0.35\\textwidth}
  \\raggedleft
  \\IfFileExists{unisole-logo.png}{\\includegraphics[height=1.45cm,keepaspectratio]{unisole-logo.png}}{}
\\end{minipage}

\\vspace{6pt}
\\noindent{\\color{BorderGray}\\rule{\\textwidth}{0.8pt}}
\\vspace{10pt}

\\noindent{\\LARGE\\bfseries Internship Log Book (${targets.total_hours} Hours)}\\\\[4pt]
{\\normalsize\\color{MutedText} Student internship record --- ${escapeLatex(college.name)}}

\\vspace{14pt}

% ============================================================================
% 1. STUDENT AND INTERNSHIP DETAILS
% ============================================================================
\\noindent{\\Large\\bfseries Student and internship details}

\\vspace{8pt}

\\noindent
\\begin{tabular}{|L{4.8cm}|L{9.8cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{Item} & \\textbf{Details} \\\\ \\hline
  Student name & ${escapeLatex(profile.name)} \\\\ \\hline
  Roll / registration no. & ${escapeLatex(student.roll_number)} \\\\ \\hline
  Course and semester & ${escapeLatex(student.class_name)} (${escapeLatex(student.subject)}) \\\\ \\hline
  College / institute & ${escapeLatex(college.name)} \\\\ \\hline
  Internship organisation & UNISOLE Skill AI Labs \\\\ \\hline
  Internship topic / field & ${escapeLatex(student.subject)} --- Applied AI \\& Digital Skills \\\\ \\hline
  Industry mentor & ${escapeLatex(mentorName)} \\\\ \\hline
  Faculty guide & ${escapeLatex(college.coordinator_name ?? '')} \\\\ \\hline
  Start date and end date & ${escapeLatex(batch.start_date)} to ${escapeLatex(batch.end_date)} \\\\ \\hline
\\end{tabular}

\\vspace{16pt}

% ============================================================================
% 2. HOUR DISTRIBUTION
% ============================================================================
\\noindent{\\Large\\bfseries Hour distribution}

\\vspace{8pt}

\\noindent
\\begin{tabular}{|L{1.6cm}|L{6.8cm}|L{2.2cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{Part} & \\textbf{Component} & \\textbf{Hours} \\\\ \\hline
  A & Theory & ${targets.min_theory_hours} \\\\ \\hline
  B & Practical & ${targets.min_practical_hours} \\\\ \\hline
  C & Practical work (project / field work) & ${targets.min_field_hours} \\\\ \\hline
   & \\textbf{Total} & \\textbf{${targets.total_hours}} \\\\ \\hline
\\end{tabular}

\\vspace{16pt}

% ============================================================================
% 3. INSTRUCTIONS
% ============================================================================
\\noindent{\\Large\\bfseries Instructions}

\\vspace{6pt}

\\noindent Fill in the log on the same day as the work. Change the suggested activities to match what you actually did. Get your mentor's signature regularly.

\\newpage

% ============================================================================
% PART A: THEORY
% ============================================================================
\\noindent{\\Large\\bfseries Part A: Theory (${targets.min_theory_hours} hours)}

\\vspace{6pt}

\\begin{longtable}{|C{0.7cm}|L{2.0cm}|L{4.2cm}|C{1.1cm}|L{4.2cm}|L{2.0cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{What I learned} & \\textbf{Mentor sign} \\\\ \\hline
  \\endfirsthead
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{What I learned} & \\textbf{Mentor sign} \\\\ \\hline
  \\endhead
  ${partARows}
\\end{longtable}

\\vspace{10pt}

% ============================================================================
% PART B: PRACTICAL
% ============================================================================
\\noindent{\\Large\\bfseries Part B: Practical (${targets.min_practical_hours} hours)}

\\vspace{6pt}

\\begin{longtable}{|C{0.7cm}|L{2.0cm}|L{4.2cm}|C{1.1cm}|L{4.2cm}|L{2.0cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{Skill gained} & \\textbf{Mentor sign} \\\\ \\hline
  \\endfirsthead
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{Skill gained} & \\textbf{Mentor sign} \\\\ \\hline
  \\endhead
  ${partBRows}
\\end{longtable}

\\vspace{10pt}

% ============================================================================
% PART C: PRACTICAL WORK / PROJECT
% ============================================================================
\\noindent{\\Large\\bfseries Part C: Practical work / project (${targets.min_field_hours} hours)}

\\vspace{6pt}

\\begin{longtable}{|C{0.7cm}|L{2.0cm}|L{4.2cm}|C{1.1cm}|L{4.2cm}|L{2.0cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{Work completed} & \\textbf{Mentor sign} \\\\ \\hline
  \\endfirsthead
  \\hline
  \\rowcolor{HeaderBg} \\textbf{No.} & \\textbf{Date} & \\textbf{Activity} & \\textbf{Hours} & \\textbf{Work completed} & \\textbf{Mentor sign} \\\\ \\hline
  \\endhead
  ${partCRows}
\\end{longtable}

\\vspace{14pt}

% ============================================================================
% WEEKLY REFLECTION
% ============================================================================
\\noindent{\\Large\\bfseries Weekly reflection (copy for each week)}

\\vspace{8pt}

\\noindent
\\begin{tabular}{|L{5.6cm}|L{9.0cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{Question} & \\textbf{Answer} \\\\ \\hline
  Week number and dates & ${escapeLatex(weekLabel)} \\\\ \\hline
  Main work done & ${escapeLatex(latestEntry?.title ?? '')} \\\\ \\hline
  New skills learned & ${escapeLatex(latestEntry?.learning_outcome ?? '')} \\\\ \\hline
  Problems faced and how I solved them & \\rule{0pt}{18pt} \\\\ \\hline
  Plan for next week & \\rule{0pt}{18pt} \\\\ \\hline
  Mentor remarks and signature & \\rule{0pt}{18pt} \\\\ \\hline
\\end{tabular}

\\vspace{16pt}

% ============================================================================
% FINAL SUMMARY
% ============================================================================
\\noindent{\\Large\\bfseries Final summary}

\\vspace{8pt}

\\noindent\\textbf{Project title:} \\rule{11.5cm}{0.4pt}\\\\[8pt]
\\textbf{What I did:} \\rule{11.9cm}{0.4pt}\\\\[8pt]
\\textbf{What I learned:} \\rule{11.1cm}{0.4pt}\\\\[8pt]
\\textbf{Suggestions:} \\rule{11.5cm}{0.4pt}

\\vspace{16pt}

% ============================================================================
% CERTIFICATION
% ============================================================================
\\noindent{\\Large\\bfseries Certification}

\\vspace{8pt}

\\noindent This is to certify that the student named above completed ${certifiedHoursText} hours of internship from \\textbf{${escapeLatex(batch.start_date)}} to \\textbf{${escapeLatex(batch.end_date)}}, and that the entries in this log book are correct to the best of my knowledge.

\\vspace{14pt}

% ============================================================================
% SIGNATURES TABLE
% ============================================================================
\\noindent
\\begin{tabular}{|L{6.4cm}|L{4.2cm}|L{4.0cm}|}
  \\hline
  \\rowcolor{HeaderBg} \\textbf{Role} & \\textbf{Name} & \\textbf{Signature and date} \\\\ \\hline
  Student & ${escapeLatex(profile.name)} & \\rule{0pt}{22pt} \\\\ \\hline
  Industry mentor & ${escapeLatex(mentorName)} & \\rule{0pt}{22pt} \\\\ \\hline
  Faculty guide & ${escapeLatex(college.coordinator_name ?? '')} & \\rule{0pt}{22pt} \\\\ \\hline
  Head of department / Principal (with seal) & & \\rule{0pt}{26pt} \\\\ \\hline
\\end{tabular}

\\end{document}
`;
}
