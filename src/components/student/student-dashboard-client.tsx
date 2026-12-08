'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  checkStudentCompletion,
  computePaceStatus,
  computeStudentHours,
  getTodayInIST,
} from '@/lib/hours/engine';
import { ProgressRing } from '@/components/student/progress-ring';
import { LogbookPreviewButton } from '@/components/student/logbook-preview-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import type {
  ActivityType,
  Batch,
  CertificateRecord,
  ChecklistStatus,
  College,
  DocumentChecklistItem,
  EntryStatus,
  HourTarget,
  Profile,
  Student,
  TimeEntry,
} from '@/types/database';

interface StudentDashboardClientProps {
  profile: Profile;
  student: Student;
  college: College;
  batch: Batch;
  targets: HourTarget;
  initialEntries: TimeEntry[];
  checklist?: DocumentChecklistItem[];
  certificate?: CertificateRecord | null;
}

const CHECKLIST_BADGE: Record<
  ChecklistStatus,
  'default' | 'success' | 'warning' | 'destructive' | 'secondary'
> = {
  approved: 'success',
  submitted: 'default',
  under_review: 'default',
  in_progress: 'warning',
  returned: 'destructive',
  not_started: 'secondary',
};

const STATUS_BADGE_VARIANT: Record<
  EntryStatus,
  'default' | 'success' | 'warning' | 'destructive' | 'secondary'
> = {
  coordinator_verified: 'success',
  mentor_verified: 'default',
  submitted: 'warning',
  returned: 'destructive',
  draft: 'secondary',
};

export function StudentDashboardClient({
  profile,
  student,
  college,
  batch,
  targets,
  initialEntries,
  checklist = [],
  certificate = null,
}: StudentDashboardClientProps) {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [date, setDate] = useState(getTodayInIST());
  const [activityType, setActivityType] = useState<ActivityType>('practical');
  const [hours, setHours] = useState('2');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [learningOutcome, setLearningOutcome] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['student-entries', student.id],
    queryFn: async () => {
      const res = await fetch('/api/entries');
      if (!res.ok) throw new Error('Failed to load entries');
      return (await res.json()) as { entries: TimeEntry[] };
    },
    initialData: { entries: initialEntries },
  });

  const entries = data.entries;
  const summary = computeStudentHours(entries);
  const completion = checkStudentCompletion(summary, targets, student, Boolean(student.mentor_signoff_at));
  const pace = computePaceStatus(
    summary.total_coordinator_verified,
    targets.total_hours,
    batch.start_date,
    batch.end_date
  );

  const overallPct =
    targets.total_hours > 0
      ? Math.min(100, Math.round((summary.total_coordinator_verified / targets.total_hours) * 100))
      : 0;

  const createEntry = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          activity_type: activityType,
          hours: Number(hours),
          title,
          description,
          learning_outcome: learningOutcome,
          status: 'submitted',
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Could not save entry');
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-entries', student.id] });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      setLearningOutcome('');
      setFormError(null);
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete entry');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-entries', student.id] });
    },
  });

  const paceBadgeVariant =
    pace.status === 'Complete' || pace.status === 'On track'
      ? 'success'
      : pace.status === 'At risk'
        ? 'warning'
        : 'destructive';

  return (
    <div className="space-y-6 pb-20">
      {/* Top Banner + LaTeX Download Actions */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{profile.name}</h1>
              <Badge variant={paceBadgeVariant}>{pace.status}</Badge>
              {targets.is_example && <Badge variant="secondary">Example 120h Batch</Badge>}
            </div>
            <p className="text-sm text-slate-600">
              {college.name} · Roll No: <strong>{student.roll_number}</strong> ·{' '}
              {student.class_name} ({student.subject})
            </p>
            <p className="text-xs text-slate-500">
              Batch: {batch.name} ({batch.start_date} to {batch.end_date}) · {targets.credits}{' '}
              NEP Credits
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/student/report">
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4" />
                Report Builder
              </Button>
            </Link>
            {certificate && (
              <Link href={`/verify/${certificate.verification_code}`}>
                <Button variant="outline" size="sm">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Certificate QR
                </Button>
              </Link>
            )}
            <LogbookPreviewButton studentName={profile.name} />
            <a href="/api/export/latex?format=pdf" download>
              <Button size="sm">
                <Download className="h-4 w-4" />
                Logbook PDF
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Overall Progress Bar */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Overall Verified Progress</CardTitle>
              <CardDescription>
                Only coordinator-verified hours count toward final internship completion.
              </CardDescription>
            </div>
            <div className="text-right text-sm">
              <span className="text-xl font-bold text-slate-900">
                {summary.total_coordinator_verified}h
              </span>{' '}
              <span className="text-slate-500">/ {targets.total_hours}h</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${overallPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Total logged: <strong>{summary.total_logged}h</strong> · Mentor verified:{' '}
              <strong>{summary.total_mentor_verified}h</strong>
            </span>
            <span>
              {pace.weeksRemaining > 0
                ? `${pace.weeksRemaining} weeks left · ${pace.hoursPerWeekNeeded}h/week needed`
                : 'Target hours achieved'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* 3 Category Progress Rings */}
      <div className="grid gap-4 md:grid-cols-3">
        <ProgressRing
          label="Theory Hours"
          verified={summary.theory_coordinator_verified}
          mentorVerified={summary.theory_mentor_verified}
          logged={summary.theory_logged}
          target={targets.min_theory_hours}
          accentColor="#4f46e5"
        />
        <ProgressRing
          label="Practical Hours"
          verified={summary.practical_coordinator_verified}
          mentorVerified={summary.practical_mentor_verified}
          logged={summary.practical_logged}
          target={targets.min_practical_hours}
          accentColor="#059669"
        />
        <ProgressRing
          label="Field Work Hours"
          verified={summary.field_work_coordinator_verified}
          mentorVerified={summary.field_work_mentor_verified}
          logged={summary.field_work_logged}
          target={targets.min_field_hours}
          accentColor="#d97706"
        />
      </div>

      {/* Completion Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            {completion.is_complete ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            )}
            Completion Eligibility
          </CardTitle>
        </CardHeader>
        <CardContent>
          {completion.is_complete ? (
            <p className="text-sm text-emerald-700">
              All completion requirements met! Your LaTeX logbook PDF and completion records are
              ready for download.
            </p>
          ) : (
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
              {completion.missing_conditions.map((cond) => (
                <li key={cond}>{cond}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 10-Item Document Checklist */}
      {checklist.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              My Internship Locker — 10-Item Document Checklist
            </CardTitle>
            <CardDescription>
              All documents required for NEP 2020 internship completion and college sign-off.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {item.item_number}. {item.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Created by: {item.created_by_role} · Reviewed by: {item.reviewed_by_role}
                  </p>
                </div>
                <Badge variant={CHECKLIST_BADGE[item.status]} className="capitalize">
                  {item.status.replace('_', ' ')}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent Time Entries */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Time Entries ({entries.length})</CardTitle>
            <CardDescription>Daily theory, practical, and field-work logs.</CardDescription>
          </div>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Entry
          </Button>
        </CardHeader>
        <CardContent>
          {entries.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No entries logged yet. Click &ldquo;Add Entry&rdquo; to log your first session.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{entry.title}</span>
                      <Badge variant="secondary" className="capitalize">
                        {entry.activity_type.replace('_', ' ')}
                      </Badge>
                      <Badge variant={STATUS_BADGE_VARIANT[entry.status]} className="capitalize">
                        {entry.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {entry.date} · {entry.hours}h · {entry.description}
                    </p>
                  </div>

                  {(entry.status === 'submitted' ||
                    entry.status === 'draft' ||
                    entry.status === 'returned') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${entry.title}`}
                      onClick={() => deleteEntry.mutate(entry.id)}
                    >
                      <Trash2 className="h-4 w-4 text-slate-500" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Floating Add Entry Button */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="fixed right-5 bottom-5 z-40 flex h-14 items-center gap-2 rounded-full bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg hover:bg-indigo-700 md:hidden"
      >
        <Plus className="h-5 w-5" />
        Add Entry
      </button>

      {/* Quick Entry Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <Card className="w-full max-w-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Quick Time Entry</CardTitle>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createEntry.mutate();
                }}
                className="space-y-3"
              >
                {formError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="entry-date">Date</Label>
                    <Input
                      id="entry-date"
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="entry-hours">Hours</Label>
                    <Input
                      id="entry-hours"
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="12"
                      required
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="entry-type">Activity Type</Label>
                  <select
                    id="entry-type"
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ActivityType)}
                    className="flex min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="theory">Theory</option>
                    <option value="practical">Practical</option>
                    <option value="field_work">Field Work</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="entry-title">Title</Label>
                  <Input
                    id="entry-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Python Data Cleaning Lab"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="entry-desc">Description</Label>
                  <Input
                    id="entry-desc"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What did you work on?"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="entry-outcome">Learning Outcome</Label>
                  <Input
                    id="entry-outcome"
                    value={learningOutcome}
                    onChange={(e) => setLearningOutcome(e.target.value)}
                    placeholder="Key takeaway for your logbook"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createEntry.isPending}>
                    {createEntry.isPending ? 'Saving...' : 'Submit Entry'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

