import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { computeStudentHours } from '@/lib/hours/engine';
import type { ReportExportInput } from '@/lib/latex/report-template';

export async function generateReportDocxBuffer(input: ReportExportInput): Promise<Buffer> {
  const { college, batch, targets, profile, student, mentorName, entries, chapters } = input;
  const hours = computeStudentHours(entries);
  const sorted = [...chapters].sort((a, b) => a.sort_order - b.sort_order);

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({ text: college.name, bold: true, size: 32, font: 'Times New Roman' }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: 'NEP 2020 INTERNSHIP REPORT',
          bold: true,
          size: 28,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 240, line: 360 },
      children: [
        new TextRun({
          text: `Student: ${profile.name} (${student.roll_number}) | ${student.class_name} - ${student.subject} | Batch: ${batch.name} | Mentor: ${mentorName}`,
          size: 24,
          font: 'Times New Roman',
        }),
      ],
    }),
  ];

  for (const ch of sorted) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 280, after: 120 },
        children: [
          new TextRun({ text: ch.title, bold: true, size: 28, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 200, line: 360 },
        children: [
          new TextRun({ text: ch.content, size: 24, font: 'Times New Roman' }),
        ],
      })
    );

    if (ch.chapter_key === 'ch2_learning_plan') {
      const rows = [
        ['Category', 'Target (h)', 'Logged (h)', 'Mentor Verified (h)', 'Coordinator Verified (h)'],
        [
          'Theory',
          String(targets.min_theory_hours),
          String(hours.theory_logged),
          String(hours.theory_mentor_verified),
          String(hours.theory_coordinator_verified),
        ],
        [
          'Practical',
          String(targets.min_practical_hours),
          String(hours.practical_logged),
          String(hours.practical_mentor_verified),
          String(hours.practical_coordinator_verified),
        ],
        [
          'Field Work',
          String(targets.min_field_hours),
          String(hours.field_work_logged),
          String(hours.field_work_mentor_verified),
          String(hours.field_work_coordinator_verified),
        ],
        [
          'Total',
          String(targets.total_hours),
          String(hours.total_logged),
          String(hours.total_mentor_verified),
          String(hours.total_coordinator_verified),
        ],
      ];

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: rows.map(
            (r, idx) =>
              new TableRow({
                children: r.map(
                  (cell) =>
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: cell,
                              bold: idx === 0 || idx === rows.length - 1,
                              size: 22,
                              font: 'Times New Roman',
                            }),
                          ],
                        }),
                      ],
                    })
                ),
              })
          ),
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1417, // 2.5 cm
              right: 1417,
              bottom: 1417,
              left: 1417,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}

