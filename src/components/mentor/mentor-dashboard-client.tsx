'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { TimeEntry } from '@/types/database';

interface MentorStudentItem {
  id: string;
  name: string;
  roll_number: string;
  class_name: string;
  verifiedHours: number;
  targetHours: number;
  reportApproved: boolean;
  pendingEntries: TimeEntry[];
}

export function MentorDashboardClient({ students }: { students: MentorStudentItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleVerifyEntry(entryId: string) {
    setBusyId(entryId);
    setMessage(null);
    try {
      const res = await fetch('/api/mentor/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'entry', entryId, action: 'verify' }),
      });
      if (res.ok) {
        setMessage('Entry verified.');
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleReturnEntry(entryId: string) {
    const reason = window.prompt('Enter reason for returning this entry:');
    if (!reason) return;
    setBusyId(entryId);
    try {
      const res = await fetch('/api/mentor/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'entry', entryId, action: 'return', reason }),
      });
      if (res.ok) {
        setMessage('Entry returned to student.');
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleApproveReport(studentId: string) {
    setBusyId(studentId);
    try {
      const res = await fetch('/api/mentor/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'report',
          studentId,
          action: 'approve',
          reason: 'Approved by mentor.',
        }),
      });
      if (res.ok) {
        setMessage('Student report approved for export.');
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Assigned Students ({students.length})</CardTitle>
          <CardDescription>
            Verify submitted hours, return incomplete entries, and approve internship reports.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {students.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-900">{s.name}</p>
                    <Badge variant="secondary">{s.roll_number}</Badge>
                    <Badge variant={s.reportApproved ? 'success' : 'warning'}>
                      {s.reportApproved ? 'Report Approved' : 'Report Pending'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {s.class_name} · Verified: {s.verifiedHours}h / {s.targetHours}h
                  </p>
                </div>

                {!s.reportApproved && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === s.id}
                    onClick={() => handleApproveReport(s.id)}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Approve Report
                  </Button>
                )}
              </div>

              {s.pendingEntries.length > 0 ? (
                <div className="divide-y divide-slate-100 rounded-lg bg-slate-50 px-3">
                  {s.pendingEntries.map((e) => (
                    <div
                      key={e.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {e.title} ({e.hours}h · {e.activity_type.replace('_', ' ')})
                        </p>
                        <p className="text-slate-500">{e.date}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === e.id}
                          onClick={() => handleReturnEntry(e.id)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Return
                        </Button>
                        <Button
                          size="sm"
                          disabled={busyId === e.id}
                          onClick={() => handleVerifyEntry(e.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Verify
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No entries waiting for mentor verification.</p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

