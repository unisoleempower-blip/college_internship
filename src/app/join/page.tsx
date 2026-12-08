'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

export default function JoinCollegePage() {
  const [registrationCode, setRegistrationCode] = useState('UNI-SML1');
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [classYear, setClassYear] = useState('B.Sc. 3rd Year');
  const [subjectStream, setSubjectStream] = useState('Computer Science');
  const [phone, setPhone] = useState('+91');
  const [email, setEmail] = useState('');
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [declarationTypedName, setDeclarationTypedName] = useState('');
  const [declarationDate, setDeclarationDate] = useState('2026-12-01');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationCode,
          full_name: fullName,
          roll_number: rollNumber,
          class_year: classYear,
          subject_stream: subjectStream,
          phone,
          email,
          declaration_accepted: declarationAccepted,
          declaration_typed_name: declarationTypedName,
          declaration_date: declarationDate,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Registration failed.');
        return;
      }
      setSuccess(
        'Registration submitted! Your college coordinator will review and approve it before you can log hours.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>College Internship Registration</CardTitle>
          <CardDescription>
            Join using your college&apos;s UNISOLE code (e.g. <code>UNI-SML1</code> or{' '}
            <code>UNI-DHR2</code>). No Aadhaar or Date of Birth required.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="code">College Join Code</Label>
                <Input
                  id="code"
                  required
                  value={registrationCode}
                  onChange={(e) => setRegistrationCode(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="roll">College Roll Number</Label>
                <Input
                  id="roll"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="GCS2410"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="classYear">Class / Year</Label>
                <Input
                  id="classYear"
                  required
                  value={classYear}
                  onChange={(e) => setClassYear(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="subject">Subject / Stream</Label>
                <Input
                  id="subject"
                  required
                  value={subjectStream}
                  onChange={(e) => setSubjectStream(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="phone">Phone (OTP)</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-800">
                Voluntary Participation Declaration
              </p>
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={declarationAccepted}
                  onChange={(e) => setDeclarationAccepted(e.target.checked)}
                  className="mt-0.5"
                  required
                />
                <span>
                  I voluntarily participate in this NEP 2020 internship programme and agree to record
                  genuine hours and field-work activities.
                </span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="typedName">Typed Full Name</Label>
                  <Input
                    id="typedName"
                    required
                    value={declarationTypedName}
                    onChange={(e) => setDeclarationTypedName(e.target.value)}
                    placeholder="Type your name"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="declDate">Date</Label>
                  <Input
                    id="declDate"
                    type="date"
                    required
                    value={declarationDate}
                    onChange={(e) => setDeclarationDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Registration'}
            </Button>
          </form>

          <p className="text-center text-xs text-slate-500">
            <Link href="/login" className="text-indigo-600 hover:underline">
              Back to Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

