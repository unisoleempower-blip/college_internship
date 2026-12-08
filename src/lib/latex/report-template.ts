import { computeStudentHours, getIsoWeekBounds } from '@/lib/hours/engine';
import { escapeLatex } from '@/lib/latex/logbook-template';
import type {
  Batch,
  College,
  HourTarget,
  Profile,
  ReportChapter,
  Student,
  TimeEntry,
} from '@/types/database';

export interface ReportExportInput {
  college: College;
  batch: Batch;
  targets: HourTarget;
  profile: Profile;
  student: Student;
  mentorName: string;
  entries: TimeEntry[];
  chapters: ReportChapter[];
}

export function generateReportLatex(input: ReportExportInput): string {
  const { college, batch, targets, profile, student, mentorName, entries, chapters } = input;
  const hours = computeStudentHours(entries);
  const sorted = [...chapters].sort((a, b) => a.sort_order - b.sort_order);

  const verified = entries
    .filter((e) => e.status === 'coordinator_verified' || e.status === 'mentor_verified')
    .sort((a, b) => a.date.localeCompare(b.date));

  const weekMap = new Map<
    string,
    { start: string; end: string; th: number; pr: number; fw: number; titles: string[] }
  >();
  for (const e of verified) {
    const { weekStart, weekEnd } = getIsoWeekBounds(e.date);
    const cur = weekMap.get(weekStart) ?? {
      start: weekStart,
      end: weekEnd,
      th: 0,
      pr: 0,
      fw: 0,
      titles: [],
    };
    if (e.activity_type === 'theory') cur.th += Number(e.hours);
    if (e.activity_type === 'practical') cur.pr += Number(e.hours);
    if (e.activity_type === 'field_work') cur.fw += Number(e.hours);
    if (!cur.titles.includes(e.title)) cur.titles.push(e.title);
    weekMap.set(weekStart, cur);
  }
  const weeks = Array.from(weekMap.values());

  const weekRows =
    weeks.length > 0
      ? weeks
          .map(
            (w, idx) =>
              `Week ${idx + 1} (${w.start} to ${w.end}) & ${escapeLatex(w.titles.slice(0, 3).join('; '))} & ${w.th} & ${w.pr} & ${w.fw} \\\\ \\midrule`
          )
          .join('\n')
      : `\\multicolumn{5}{c}{\\textit{No verified entries yet.}} \\\\ \\midrule`;

  const chapterSections = sorted
    .filter((c) => !['title_page', 'table_of_contents'].includes(c.chapter_key))
    .map((c) => {
      const lockedTable =
        c.chapter_key === 'ch2_learning_plan'
          ? `
\\subsection*{Verified Week-Wise Activity Table (System-Locked)}
\\begin{longtable}{@{}L{0.25\\textwidth}L{0.46\\textwidth}rrr@{}}
  \\toprule
  \\textbf{Week} & \\textbf{Activities} & \\textbf{Th.} & \\textbf{Pr.} & \\textbf{Fw.} \\\\
  \\midrule
  \\endhead
  ${weekRows}
\\end{longtable}

\\subsection*{Hours Summary (System-Locked)}
\\begin{tabularx}{\\textwidth}{@{}Xrrrr@{}}
  \\toprule
  \\textbf{Category} & \\textbf{Target} & \\textbf{Logged} & \\textbf{Mentor} & \\textbf{Coordinator} \\\\
  \\midrule
  Theory & ${targets.min_theory_hours} & ${hours.theory_logged} & ${hours.theory_mentor_verified} & ${hours.theory_coordinator_verified} \\\\
  Practical & ${targets.min_practical_hours} & ${hours.practical_logged} & ${hours.practical_mentor_verified} & ${hours.practical_coordinator_verified} \\\\
  Field Work & ${targets.min_field_hours} & ${hours.field_work_logged} & ${hours.field_work_mentor_verified} & ${hours.field_work_coordinator_verified} \\\\
  \\midrule
  \\textbf{Total} & \\textbf{${targets.total_hours}} & \\textbf{${hours.total_logged}} & \\textbf{${hours.total_mentor_verified}} & \\textbf{${hours.total_coordinator_verified}} \\\\
  \\bottomrule
\\end{tabularx}
`
          : '';

      const screenshotBoxes =
        c.chapter_key === 'ch3_project_work'
          ? `
\\subsection*{Project Screenshots \\& Implementation Evidence}

\\begin{center}
\\fbox{\\parbox{0.92\\textwidth}{
  \\vspace{2.4cm}
  \\centering\\color{MutedText}\\textit{[ Space for Screenshot 1: Project Setup / System Architecture / Workspace ]}
  \\vspace{2.4cm}
}}
\\par\\vspace{4pt}
{\\small\\textbf{Figure 3.1:} Project workspace and initial implementation setup.}
\\end{center}

\\vspace{10pt}

\\begin{center}
\\fbox{\\parbox{0.92\\textwidth}{
  \\vspace{2.4cm}
  \\centering\\color{MutedText}\\textit{[ Space for Screenshot 2: Core Practical Output / Application / Analysis Results ]}
  \\vspace{2.4cm}
}}
\\par\\vspace{4pt}
{\\small\\textbf{Figure 3.2:} Core practical execution and output verification.}
\\end{center}

\\vspace{10pt}

\\begin{center}
\\fbox{\\parbox{0.92\\textwidth}{
  \\vspace{2.4cm}
  \\centering\\color{MutedText}\\textit{[ Space for Screenshot 3: Field Work / Testing / Final Demonstration ]}
  \\vspace{2.4cm}
}}
\\par\\vspace{4pt}
{\\small\\textbf{Figure 3.3:} Testing, field validation, and final outcome.}
\\end{center}
`
          : '';

      return `\\section{${escapeLatex(c.title)}}
${escapeLatex(c.content)}
${lockedTable}
${screenshotBoxes}
\\clearpage`;
    })
    .join('\n\n');

  return `\\documentclass[12pt,a4paper]{article}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{mathptmx}
\\usepackage{setspace}
\\usepackage{graphicx}
\\usepackage{booktabs}
\\usepackage{longtable}
\\usepackage{tabularx}
\\usepackage{array}
\\usepackage{xcolor}
\\usepackage{fancyhdr}
\\usepackage{titlesec}
\\usepackage[hidelinks]{hyperref}

\\definecolor{MutedText}{HTML}{475569}
\\definecolor{BorderGray}{HTML}{CBD5E1}

\\newcolumntype{L}[1]{>{\\raggedright\\arraybackslash}p{#1}}
\\onehalfspacing
\\renewcommand{\\arraystretch}{1.35}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot[C]{\\thepage}
\\renewcommand{\\headrulewidth}{0pt}

\\titleformat{\\section}{\\fontsize{14}{17}\\selectfont\\bfseries}{}{0em}{}

\\begin{document}
\\begin{titlepage}
  \\noindent
  \\begin{minipage}[c]{0.62\\textwidth}
    \\IfFileExists{college-logo.png}{\\includegraphics[height=1.5cm,keepaspectratio]{college-logo.png}}{}
  \\end{minipage}%
  \\hfill
  \\begin{minipage}[c]{0.35\\textwidth}
    \\raggedleft
    \\IfFileExists{unisole-logo.png}{\\includegraphics[height=1.5cm,keepaspectratio]{unisole-logo.png}}{}
  \\end{minipage}

  \\vspace{24pt}
  \\centering
  {\\LARGE\\bfseries ${escapeLatex(college.name)}}\\\\[6pt]
  {\\large ${escapeLatex(college.university)}}\\\\[28pt]
  {\\LARGE\\bfseries NEP 2020 INTERNSHIP REPORT}\\\\[10pt]
  {\\large Stream / Subject: \\textbf{${escapeLatex(student.subject)}} \\quad|\\quad ${escapeLatex(batch.name)}}\\\\[36pt]
  \\begin{tabular}{ll}
    \\textbf{Student Name:} & ${escapeLatex(profile.name)} \\\\
    \\textbf{Roll Number:} & ${escapeLatex(student.roll_number)} \\\\
    \\textbf{Class \\& Stream:} & ${escapeLatex(student.class_name)} (${escapeLatex(student.subject)}) \\\\
    \\textbf{Internship Period:} & ${escapeLatex(batch.start_date)} to ${escapeLatex(batch.end_date)} \\\\
    \\textbf{UNISOLE Mentor:} & ${escapeLatex(mentorName)} \\\\
    \\textbf{College Coordinator:} & ${escapeLatex(college.coordinator_name ?? 'Coordinator')} \\\\
  \\end{tabular}
  \\vfill
  {\\normalsize Industry Partner: \\textbf{UNISOLE Skill AI Labs}}
\\end{titlepage}

\\tableofcontents
\\clearpage

${chapterSections}

\\end{document}
`;
}
