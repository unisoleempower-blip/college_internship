import * as XLSX from 'xlsx';
import { computeStudentHours } from '@/lib/hours/engine';
import { escapeLatex } from '@/lib/latex/logbook-template';
import type { Batch, College, CollegeReport, HourTarget, ReportChapter, TimeEntry } from '@/types/database';

export interface StudentCollegeReportPayload {
  college: College;
  batch: Batch;
  targets: HourTarget;
  studentName: string;
  rollNumber: string;
  className: string;
  subject: string;
  registrationStatus: string;
  entries: TimeEntry[];
  chapters: ReportChapter[];
  report: CollegeReport;
}

export function generateCollegeReportLatex(data: StudentCollegeReportPayload): string {
  const hours = computeStudentHours(data.entries);
  const reportApproved =
    data.chapters.length > 0 && data.chapters.every((c) => c.status === 'approved');

  return `\\documentclass[11pt,a4paper]{article}
\\usepackage[margin=2.2cm]{geometry}
\\usepackage{mathptmx}
\\usepackage{booktabs}
\\usepackage{tabularx}
\\usepackage{graphicx}
\\usepackage[hidelinks]{hyperref}
\\renewcommand{\\arraystretch}{1.3}

\\begin{document}
\\begin{center}
  \\IfFileExists{unisole-logo.png}{\\includegraphics[height=1.8cm]{unisole-logo.png}\\\\[6pt]}{}
  {\\Large\\bfseries ${escapeLatex(data.college.name)}}\\\\[4pt]
  {\\normalsize ${escapeLatex(data.college.university)} --- College Evaluation Summary}\\\\[8pt]
  \\rule{\\textwidth}{1pt}
\\end{center}

\\section*{Student College Report}
\\begin{tabularx}{\\textwidth}{@{}p{4.8cm}X@{}}
  \\toprule
  \\textbf{Student Name} & ${escapeLatex(data.studentName)} \\\\
  \\textbf{Roll Number} & ${escapeLatex(data.rollNumber)} \\\\
  \\textbf{Class \\& Subject} & ${escapeLatex(data.className)} (${escapeLatex(data.subject)}) \\\\
  \\textbf{Registration Status} & ${escapeLatex(data.registrationStatus)} \\\\
  \\textbf{Internship Period} & ${escapeLatex(data.batch.start_date)} to ${escapeLatex(data.batch.end_date)} \\\\
  \\textbf{Attendance \\& Participation} & ${data.report.attendance_pct}\\% \\\\
  \\textbf{Assignments Summary} & ${escapeLatex(data.report.assignment_summary)} \\\\
  \\textbf{Mentor Remark} & ${escapeLatex(data.report.mentor_remark)} \\\\
  \\textbf{Recommended Grade} & ${escapeLatex(data.report.recommended_grade || 'Pending')} \\\\
  \\textbf{Internship Report Approved} & ${reportApproved ? 'Yes' : 'No'} \\\\
  \\textbf{Coordinator Decision} & ${escapeLatex(data.report.decision ?? 'Pending')} \\\\
  \\textbf{Coordinator Remarks} & ${escapeLatex(data.report.coordinator_remarks ?? '---')} \\\\
  \\textbf{Verification Code} & \\texttt{${escapeLatex(data.report.verification_code)}} \\\\
  \\bottomrule
\\end{tabularx}

\\section*{Verified Hours Breakdown}
\\begin{tabularx}{\\textwidth}{@{}Xrrrr@{}}
  \\toprule
  \\textbf{Category} & \\textbf{Target (h)} & \\textbf{Logged (h)} & \\textbf{Mentor (h)} & \\textbf{Coordinator (h)} \\\\
  \\midrule
  Theory & ${data.targets.min_theory_hours} & ${hours.theory_logged} & ${hours.theory_mentor_verified} & ${hours.theory_coordinator_verified} \\\\
  Practical & ${data.targets.min_practical_hours} & ${hours.practical_logged} & ${hours.practical_mentor_verified} & ${hours.practical_coordinator_verified} \\\\
  Field Work & ${data.targets.min_field_hours} & ${hours.field_work_logged} & ${hours.field_work_mentor_verified} & ${hours.field_work_coordinator_verified} \\\\
  \\midrule
  \\textbf{Total} & \\textbf{${data.targets.total_hours}} & \\textbf{${hours.total_logged}} & \\textbf{${hours.total_mentor_verified}} & \\textbf{${hours.total_coordinator_verified}} \\\\
  \\bottomrule
\\end{tabularx}
\\end{document}
`;
}

export function generateBatchExcelBuffer(rows: StudentCollegeReportPayload[]): Buffer {
  const sheetRows = rows.map((r) => {
    const h = computeStudentHours(r.entries);
    const reportApproved = r.chapters.length > 0 && r.chapters.every((c) => c.status === 'approved');
    return {
      'Roll Number': r.rollNumber,
      'Student Name': r.studentName,
      Class: r.className,
      Subject: r.subject,
      'Theory Verified (h)': h.theory_coordinator_verified,
      'Practical Verified (h)': h.practical_coordinator_verified,
      'Field Verified (h)': h.field_work_coordinator_verified,
      'Total Verified (h)': h.total_coordinator_verified,
      'Target (h)': r.targets.total_hours,
      'Attendance %': r.report.attendance_pct,
      'Report Approved': reportApproved ? 'Yes' : 'No',
      'Recommended Grade': r.report.recommended_grade,
      'Coordinator Decision': r.report.decision ?? 'Pending',
      'Verification Code': r.report.verification_code,
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sheetRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Batch College Report');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

