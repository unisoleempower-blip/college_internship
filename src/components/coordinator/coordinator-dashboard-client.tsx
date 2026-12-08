'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Download, FileSpreadsheet, XCircle } from 'lucide-react';
import { LogbookPreviewButton } from '@/components/student/logbook-preview-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CollegeReportDecision, Registration } from '@/types/database';

interface CoordinatorStudentRow {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  className: string;
  subject: string;
  verifiedHours: number;
  loggedHours: number;
  targetHours: number;
  checklistApprovedCount: number;
  decision: CollegeReportDecision | null;
}

export function CoordinatorDashboardClient({
  collegeName,
  registrationCode,
  pendingRegistrations,
  students,
}: {
  collegeName: string;
  registrationCode: string;
  pendingRegistrations: Registration[];
  students: CoordinatorStudentRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleRegistrationDecision(id: string, decision: 'approved' | 'rejected') {
    let reason: string | undefined;
    if (decision === 'rejected') {
      const input = window.prompt('Enter rejection reason:');
      if (!input) return;
      reason = input;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/registrations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason }),
      });
      if (res.ok) {
        setNotice(`Registration ${decision}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCollegeDecision(studentId: string, decision: CollegeReportDecision) {
    setBusyId(studentId);
    try {
      const res = await fetch('/api/coordinator/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, decision }),
      });
      if (res.ok) {
        setNotice(`College report marked as ${decision.replace('_', ' ')}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* College Header & Batch Excel Export */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{collegeName}</CardTitle>
            <CardDescription>
              Join Code: <code className="font-semibold text-indigo-700">{registrationCode}</code> ·
              Strict college-isolated view
            </CardDescription>
          </div>
          <a href="/api/coordinator/decision?format=xlsx" download>
            <Button variant="outline" size="sm">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Export Batch Excel (.xlsx)
            </Button>
          </a>
        </CardHeader>
      </Card>

      {/* Pending Registrations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Pending Student Registrations ({pendingRegistrations.length})
          </CardTitle>
          <CardDescription>
            Approve registrations to create each student&apos;s 10-item document locker.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingRegistrations.length === 0 ? (
            <p className="text-sm text-slate-500">No pending registrations.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingRegistrations.map((reg) => (
                <div
                  key={reg.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {reg.full_name} ({reg.roll_number})
                    </p>
                    <p className="text-xs text-slate-500">
                      {reg.class_year} · {reg.subject_stream} · Declaration signed:{' '}
                      {reg.declaration_typed_name} ({reg.declaration_date})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === reg.id}
                      onClick={() => handleRegistrationDecision(reg.id, 'rejected')}
                    >
                      <XCircle className="h-4 w-4 text-red-600" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      disabled={busyId === reg.id}
                      onClick={() => handleRegistrationDecision(reg.id, 'approved')}
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* College Students & LaTeX Logbook Downloads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">College Students ({students.length})</CardTitle>
          <CardDescription>
            Preview or download LaTeX logbooks and record final college report decisions.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {students.map((s) => (
            <div
              key={s.id}
              className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                  <Badge variant="secondary">{s.rollNumber}</Badge>
                  <Badge variant="default">{s.checklistApprovedCount}/10 docs</Badge>
                  {s.decision && (
                    <Badge variant={s.decision === 'completed' ? 'success' : 'warning'}>
                      {s.decision.replace('_', ' ')}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {s.className} · {s.subject} · Verified: {s.verifiedHours}/{s.targetHours}h (Logged:{' '}
                  {s.loggedHours}h)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`College decision for ${s.name}`}
                  value={s.decision ?? ''}
                  disabled={busyId === s.id}
                  onChange={(e) => {
                    if (e.target.value) {
                      handleCollegeDecision(s.id, e.target.value as CollegeReportDecision);
                    }
                  }}
                  className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="">Set Decision...</option>
                  <option value="completed">Completed</option>
                  <option value="not_completed">Not Completed</option>
                  <option value="extension_needed">Extension Needed</option>
                </select>
                <LogbookPreviewButton studentEmail={s.email} studentName={s.name} />
                <a
                  href={`/api/export/latex?format=pdf&studentEmail=${encodeURIComponent(s.email)}`}
                  download
                >
                  <Button size="sm">
                    <Download className="h-4 w-4" />
                    Logbook PDF
                  </Button>
                </a>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

