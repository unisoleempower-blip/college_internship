import Link from 'next/link';
import { BookOpen, CheckCircle2, Clock, FileText, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              U
            </span>
            <div>
              <p className="text-base font-semibold text-slate-900">UNISOLE Internship Tracker</p>
              <p className="text-xs text-slate-500">UNISOLE Skill AI Labs · Himachal Pradesh</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/join">
              <Button size="sm">Join with College Code</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-12">
        <section className="mx-auto max-w-3xl text-center">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800">
            NEP 2020 Undergraduate Internship Compliance
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Logbook, Verified Hours &amp; Final Report — in One Place
          </h1>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Track theory, practical, and field-work hours from your phone. Get mentor and college
            coordinator verification, and export your college-formatted logbook, report, and
            QR-verified certificate.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login">
              <Button size="lg">Open Dashboard</Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" size="lg">
                New Student Sign Up
              </Button>
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <Clock className="mb-2 h-6 w-6 text-indigo-600" />
              <CardTitle>30-Second Logging</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Record theory, practical, and field-work hours on mobile with automatic cap and
              overlap checks.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-600" />
              <CardTitle>2-Level Verification</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Only verified hours count toward completion: UNISOLE mentor review followed by college
              coordinator sign-off.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <BookOpen className="mb-2 h-6 w-6 text-amber-600" />
              <CardTitle>Auto Logbook &amp; Report</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Compile weekly logbook PDFs and chapter-by-chapter reports (PDF &amp; DOCX) directly
              from verified entries.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <ShieldCheck className="mb-2 h-6 w-6 text-indigo-600" />
              <CardTitle>QR Verification</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              Issued certificates include a tamper-evident QR code linked to a public verification
              page.
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
          <span>© 2026 UNISOLE Skill AI Labs</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-slate-900 underline-offset-4 hover:underline">
              Privacy Note
            </Link>
            <Link href="/login" className="flex items-center gap-1 hover:text-slate-900">
              <FileText className="h-3.5 w-3.5" /> Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
