'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { LogbookPreviewButton } from '@/components/student/logbook-preview-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import type {
  ActivityType,
  ChecklistStatus,
  College,
  CollegeStream,
  DocumentChecklistItem,
  TimeEntry,
} from '@/types/database';

export interface AdminStudentView {
  id: string;
  collegeId: string;
  streamId: string | null;
  name: string;
  rollNumber: string;
  className: string;
  subject: string;
  email: string;
  verifiedHours: number;
  targetHours: number;
  reportApproved: boolean;
  entries: TimeEntry[];
  checklist: DocumentChecklistItem[];
}

export function AdminDashboardClient({
  colleges,
  streams,
  students,
}: {
  colleges: College[];
  streams: CollegeStream[];
  students: AdminStudentView[];
}) {
  const router = useRouter();
  const [selectedCollegeId, setSelectedCollegeId] = useState<string | null>(
    colleges[0]?.id ?? null
  );
  const [selectedStreamId, setSelectedStreamId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Level 1: Create College
  const [cname, setCname] = useState('');
  const [ccode, setCcode] = useState('');
  const [cdistrict, setCdistrict] = useState('');
  const [cuniv, setCuniv] = useState('Sardar Patel University, Mandi');
  const [ctotalHours, setCtotalHours] = useState('120');

  // Level 2: Add Stream
  const [streamName, setStreamName] = useState('');
  const [streamCode, setStreamCode] = useState('');

  // Level 3: Add Student inside Stream
  const [sname, setSname] = useState('');
  const [sroll, setSroll] = useState('');
  const [sclass, setSclass] = useState('3rd Year');
  const [semail, setSemail] = useState('');
  const [sphone, setSphone] = useState('+91');

  // Level 4: Add Logbook Entry for Student
  const [edate, setEdate] = useState('2026-11-20');
  const [ehours, setEhours] = useState('4');
  const [etype, setEtype] = useState<ActivityType>('practical');
  const [etitle, setEtitle] = useState('');
  const [edesc, setEdesc] = useState('');

  const selectedCollege = colleges.find((c) => c.id === selectedCollegeId) ?? null;
  const collegeStreams = streams.filter((st) => st.college_id === selectedCollege?.id);
  const selectedStream = collegeStreams.find((st) => st.id === selectedStreamId) ?? null;

  const streamStudents = selectedStream
    ? students.filter(
        (s) =>
          s.collegeId === selectedCollege?.id &&
          (s.streamId === selectedStream.id ||
            s.subject.toLowerCase() === selectedStream.name.toLowerCase())
      )
    : [];

  const selectedStudent = students.find((s) => s.id === selectedStudentId) ?? null;

  async function handleCreateCollege(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const total = Number(ctotalHours) || 120;
    const res = await fetch('/api/admin/colleges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cname,
        code: ccode,
        district: cdistrict,
        university: cuniv,
        rules: {
          duration_weeks: 12,
          credits: 4,
          total_hours: total,
          min_theory_hours: Math.round(total * 0.25),
          min_practical_hours: Math.round(total * 0.5),
          min_field_hours: Math.round(total * 0.25),
          daily_cap_hours: 10,
          weekly_cap_hours: 40,
        },
      }),
    });
    const json = (await res.json()) as { college?: College; error?: string };
    if (!res.ok) {
      setError(json.error ?? 'Failed to create college');
      return;
    }
    setCname('');
    setCcode('');
    setCdistrict('');
    if (json.college) {
      setSelectedCollegeId(json.college.id);
      setSelectedStreamId(null);
      setSelectedStudentId(null);
    }
    setMessage('College created. Add streams/branches inside it below.');
    router.refresh();
  }

  async function handleAddStream(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCollege) return;
    setMessage(null);
    setError(null);
    const res = await fetch('/api/admin/streams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collegeId: selectedCollege.id,
        name: streamName,
        code: streamCode,
      }),
    });
    const json = (await res.json()) as { stream?: CollegeStream; error?: string };
    if (!res.ok) {
      setError(json.error ?? 'Could not add stream');
      return;
    }
    setStreamName('');
    setStreamCode('');
    setMessage(`Stream "${json.stream?.name}" added to ${selectedCollege.name}.`);
    router.refresh();
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCollege || !selectedStream) return;
    setMessage(null);
    setError(null);

    const res = await fetch('/api/admin/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'student',
        collegeId: selectedCollege.id,
        streamId: selectedStream.id,
        full_name: sname,
        roll_number: sroll,
        class_name: `${selectedStream.name} ${sclass}`,
        subject: selectedStream.name,
        email: semail,
        phone: sphone,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error ?? 'Could not add student');
      return;
    }
    setSname('');
    setSroll('');
    setSemail('');
    setMessage(`Added ${sname} to ${selectedStream.name} (${selectedCollege.code}).`);
    router.refresh();
  }

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudent) return;
    setMessage(null);
    setError(null);
    const res = await fetch('/api/admin/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'entry',
        studentId: selectedStudent.id,
        date: edate,
        activity_type: etype,
        hours: Number(ehours),
        title: etitle,
        description: edesc,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error ?? 'Could not add logbook entry');
      return;
    }
    setEtitle('');
    setEdesc('');
    setMessage('Formal logbook entry added & verified.');
    router.refresh();
  }

  async function handleUpdateChecklist(itemNumber: number, status: ChecklistStatus) {
    if (!selectedStudent) return;
    setMessage(null);
    const res = await fetch('/api/admin/students', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: selectedStudent.id, itemNumber, status }),
    });
    if (res.ok) {
      setMessage('Document status updated.');
      router.refresh();
    }
  }

  async function handleRegenerateCode(collegeId: string) {
    await fetch('/api/admin/colleges', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeId }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <button
          type="button"
          onClick={() => {
            setSelectedCollegeId(null);
            setSelectedStreamId(null);
            setSelectedStudentId(null);
          }}
          className={`font-medium ${
            !selectedCollege ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Colleges
        </button>

        {selectedCollege && (
          <>
            <ChevronRight className="h-4 w-4 text-slate-400" />
            <button
              type="button"
              onClick={() => {
                setSelectedStreamId(null);
                setSelectedStudentId(null);
              }}
              className={`font-medium ${
                !selectedStream ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {selectedCollege.name}
            </button>
          </>
        )}

        {selectedStream && (
          <>
            <ChevronRight className="h-4 w-4 text-slate-400" />
            <button
              type="button"
              onClick={() => setSelectedStudentId(null)}
              className={`font-medium ${
                !selectedStudent ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {selectedStream.name}
            </button>
          </>
        )}

        {selectedStudent && (
          <>
            <ChevronRight className="h-4 w-4 text-slate-400" />
            <span className="font-semibold text-indigo-700">
              {selectedStudent.name} ({selectedStudent.rollNumber})
            </span>
          </>
        )}
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* LEVEL 1: COLLEGES */}
      {!selectedCollege && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Select a College ({colleges.length})</CardTitle>
            <CardDescription>
              Choose a college to view its subject streams/branches, students, and internship
              documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {colleges.map((c) => {
                const stCount = streams.filter((st) => st.college_id === c.id).length;
                const stuCount = students.filter((s) => s.collegeId === c.id).length;
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setSelectedCollegeId(c.id);
                      setSelectedStreamId(null);
                      setSelectedStudentId(null);
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-500 hover:shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      {c.logo_url ? (
                        <img
                          src={c.logo_url}
                          alt={c.name}
                          className="h-12 w-12 rounded-lg border border-slate-200 object-contain p-0.5"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <Building2 className="h-6 w-6" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.district} · {c.university}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <Badge variant="secondary">{stCount} streams</Badge>
                          <Badge variant="default">{stuCount} students</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleCreateCollege}
              className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-6"
            >
              <div className="sm:col-span-2">
                <Label htmlFor="cname">Add New College</Label>
                <Input
                  id="cname"
                  required
                  value={cname}
                  onChange={(e) => setCname(e.target.value)}
                  placeholder="Govt. Degree College ..."
                />
              </div>
              <div>
                <Label htmlFor="ccode">Code</Label>
                <Input
                  id="ccode"
                  required
                  value={ccode}
                  onChange={(e) => setCcode(e.target.value)}
                  placeholder="GDC-MND"
                />
              </div>
              <div>
                <Label htmlFor="cdist">District</Label>
                <Input
                  id="cdist"
                  required
                  value={cdistrict}
                  onChange={(e) => setCdistrict(e.target.value)}
                  placeholder="Mandi"
                />
              </div>
              <div>
                <Label htmlFor="chours">Target Hours</Label>
                <Input
                  id="chours"
                  type="number"
                  value={ctotalHours}
                  onChange={(e) => setCtotalHours(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" className="w-full" size="sm">
                  <Plus className="h-4 w-4" />
                  Create
                </Button>
              </div>
              <div className="sm:col-span-6">
                <Label htmlFor="cuniv">Affiliated University</Label>
                <Input
                  id="cuniv"
                  required
                  value={cuniv}
                  onChange={(e) => setCuniv(e.target.value)}
                />
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* LEVEL 2: SUBJECT STREAMS / BRANCHES INSIDE SELECTED COLLEGE */}
      {selectedCollege && !selectedStream && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {selectedCollege.logo_url && (
                <img
                  src={selectedCollege.logo_url}
                  alt={selectedCollege.name}
                  className="h-14 w-14 rounded-lg border border-slate-200 object-contain p-0.5"
                />
              )}
              <div>
                <CardTitle>{selectedCollege.name}</CardTitle>
                <CardDescription>
                  {selectedCollege.university} · District: {selectedCollege.district} · Join Code:{' '}
                  <strong>{selectedCollege.registration_code}</strong>
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRegenerateCode(selectedCollege.id)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate Code
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedCollegeId(null);
                  setSelectedStreamId(null);
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                All Colleges
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Step 2: Select a Subject Stream / Branch ({collegeStreams.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {collegeStreams.map((st) => {
                  const count = students.filter(
                    (s) =>
                      s.collegeId === selectedCollege.id &&
                      (s.streamId === st.id ||
                        s.subject.toLowerCase() === st.name.toLowerCase())
                  ).length;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setSelectedStreamId(st.id);
                        setSelectedStudentId(null);
                      }}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-500 hover:bg-indigo-50/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                          <p className="text-xs text-slate-500">Code: {st.code}</p>
                        </div>
                      </div>
                      <Badge variant="default">{count} students</Badge>
                    </button>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleAddStream}
              className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
            >
              <div className="sm:col-span-2">
                <Label htmlFor="stName">Add Stream / Subject Name</Label>
                <Input
                  id="stName"
                  required
                  value={streamName}
                  onChange={(e) => setStreamName(e.target.value)}
                  placeholder="e.g. B.A. / M.Sc. / PGDCA"
                />
              </div>
              <div>
                <Label htmlFor="stCode">Short Code</Label>
                <Input
                  id="stCode"
                  required
                  value={streamCode}
                  onChange={(e) => setStreamCode(e.target.value)}
                  placeholder="BA"
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" size="sm" className="w-full">
                  <Plus className="h-4 w-4" />
                  Add Stream
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* LEVEL 3: STUDENTS INSIDE SELECTED STREAM */}
      {selectedCollege && selectedStream && !selectedStudent && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Step 3: {selectedStream.name} Students ({streamStudents.length})
              </CardTitle>
              <CardDescription>
                {selectedCollege.name} · Select a student to maintain their formal Logbook &amp;
                Internship Report.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedStreamId(null)}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Streams
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              onSubmit={handleAddStudent}
              className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-6"
            >
              <div className="sm:col-span-2">
                <Label htmlFor="sname">Add Student to {selectedStream.name}</Label>
                <Input
                  id="sname"
                  required
                  value={sname}
                  onChange={(e) => setSname(e.target.value)}
                  placeholder="Student Full Name"
                />
              </div>
              <div>
                <Label htmlFor="sroll">Roll Number</Label>
                <Input
                  id="sroll"
                  required
                  value={sroll}
                  onChange={(e) => setSroll(e.target.value)}
                  placeholder={`SKG-${selectedStream.code}-09`}
                />
              </div>
              <div>
                <Label htmlFor="sclass">Year</Label>
                <Input
                  id="sclass"
                  required
                  value={sclass}
                  onChange={(e) => setSclass(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="semail">Email</Label>
                <Input
                  id="semail"
                  type="email"
                  required
                  value={semail}
                  onChange={(e) => setSemail(e.target.value)}
                  placeholder="student@college.in"
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" size="sm" className="w-full">
                  <UserPlus className="h-4 w-4" />
                  Add Student
                </Button>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="sphone">Phone</Label>
                <Input
                  id="sphone"
                  value={sphone}
                  onChange={(e) => setSphone(e.target.value)}
                />
              </div>
            </form>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {streamStudents.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  No students in {selectedStream.name} yet. Add one above.
                </p>
              ) : (
                streamStudents.map((s) => {
                  const approvedDocs = s.checklist.filter((c) => c.status === 'approved').length;
                  return (
                    <div
                      key={s.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Users className="h-4 w-4 text-slate-400" />
                          <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                          <Badge variant="secondary">{s.rollNumber}</Badge>
                          <Badge variant="default">
                            {s.verifiedHours}/{s.targetHours}h
                          </Badge>
                          <Badge variant="success">{approvedDocs}/10 docs</Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {s.className} · {s.email}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <LogbookPreviewButton studentEmail={s.email} studentName={s.name} />
                        <Button size="sm" onClick={() => setSelectedStudentId(s.id)}>
                          <BookOpen className="h-4 w-4" />
                          Maintain Logbook &amp; Report
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* LEVEL 4: STUDENT FORMAL INTERNSHIP DOCUMENTATION */}
      {selectedCollege && selectedStream && selectedStudent && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{selectedStudent.name}</CardTitle>
                  <Badge variant="secondary">{selectedStudent.rollNumber}</Badge>
                  <Badge variant="default">{selectedStream.name}</Badge>
                  <Badge variant={selectedStudent.reportApproved ? 'success' : 'warning'}>
                    {selectedStudent.reportApproved ? 'Report Approved' : 'Report Draft'}
                  </Badge>
                </div>
                <CardDescription>
                  {selectedCollege.name} · Verified Hours: {selectedStudent.verifiedHours}/
                  {selectedStudent.targetHours}h
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedStudentId(null)}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to {selectedStream.name}
              </Button>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Logbook
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <LogbookPreviewButton
                    studentEmail={selectedStudent.email}
                    studentName={selectedStudent.name}
                    label="Preview"
                  />
                  <a
                    href={`/api/export/latex?format=pdf&studentEmail=${encodeURIComponent(selectedStudent.email)}`}
                    download
                  >
                    <Button size="sm">
                      <Download className="h-4 w-4" />
                      PDF
                    </Button>
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Internship Report
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <LogbookPreviewButton
                    studentName={selectedStudent.name}
                    label="Preview"
                    modalTitle="Internship Report Preview"
                    customPdfInlineUrl={`/api/report/export?format=pdf&inline=1&studentId=${encodeURIComponent(selectedStudent.id)}`}
                    customPdfDownloadUrl={`/api/report/export?format=pdf&studentId=${encodeURIComponent(selectedStudent.id)}`}
                  />
                  <a
                    href={`/api/report/export?format=pdf&studentId=${encodeURIComponent(selectedStudent.id)}`}
                    download
                  >
                    <Button size="sm" variant="secondary">
                      <Download className="h-4 w-4" />
                      PDF
                    </Button>
                  </a>
                  <a
                    href={`/api/report/export?format=docx&studentId=${encodeURIComponent(selectedStudent.id)}`}
                    download
                  >
                    <Button size="sm" variant="outline">
                      <FileText className="h-4 w-4" />
                      DOCX
                    </Button>
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Existing Logbook Entries */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Recorded Logbook Entries ({selectedStudent.entries.length})
              </CardTitle>
              <CardDescription>
                All theory, practical, and field-work sessions included in {selectedStudent.name}
                &apos;s formal logbook.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100">
              {selectedStudent.entries.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No logbook entries yet. Add the first entry below.
                </p>
              ) : (
                selectedStudent.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{entry.title}</p>
                      <p className="text-xs text-slate-500">
                        {entry.date} · {entry.hours}h ·{' '}
                        <span className="capitalize">{entry.activity_type.replace('_', ' ')}</span>
                        {entry.learning_outcome ? ` — ${entry.learning_outcome}` : ''}
                      </p>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {entry.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Add Logbook Entry */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Maintain Logbook — Add Entry</CardTitle>
                <CardDescription>
                  Record formal theory, practical, or field-work sessions for {selectedStudent.name}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddEntry} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label htmlFor="edate">Date</Label>
                      <Input
                        id="edate"
                        type="date"
                        required
                        value={edate}
                        onChange={(e) => setEdate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="ehours">Hours</Label>
                      <Input
                        id="ehours"
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="10"
                        required
                        value={ehours}
                        onChange={(e) => setEhours(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="etype">Category</Label>
                      <select
                        id="etype"
                        value={etype}
                        onChange={(e) => setEtype(e.target.value as ActivityType)}
                        className="flex min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-2 text-sm"
                      >
                        <option value="theory">Theory</option>
                        <option value="practical">Practical</option>
                        <option value="field_work">Field Work</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="etitle">Activity / Module Title</Label>
                    <Input
                      id="etitle"
                      required
                      value={etitle}
                      onChange={(e) => setEtitle(e.target.value)}
                      placeholder="e.g. Financial Data Analysis Lab"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edesc">Description &amp; Outcome</Label>
                    <Input
                      id="edesc"
                      required
                      value={edesc}
                      onChange={(e) => setEdesc(e.target.value)}
                      placeholder="Formal summary of work completed"
                    />
                  </div>
                  <Button type="submit" size="sm">
                    <Plus className="h-4 w-4" />
                    Save Entry to Logbook
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* 10-Item Formal Document Checklist */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">10-Item Formal Document Checklist</CardTitle>
                <CardDescription>
                  Track approval status of logbook, report, viva, and certificates.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {selectedStudent.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-slate-800">
                      {item.item_number}. {item.title}
                    </span>
                    <select
                      aria-label={`Status for ${item.title}`}
                      value={item.status}
                      onChange={(e) =>
                        handleUpdateChecklist(
                          item.item_number,
                          e.target.value as ChecklistStatus
                        )
                      }
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="submitted">Submitted</option>
                      <option value="under_review">Under Review</option>
                      <option value="approved">Approved</option>
                      <option value="returned">Returned</option>
                    </select>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
