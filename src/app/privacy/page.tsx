import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle>Privacy Note — UNISOLE Internship Tracker</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            UNISOLE Internship Tracker collects only the information necessary to record, verify,
            and certify undergraduate NEP 2020 internship hours and reports for participating
            colleges.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>Access Control:</strong> Student records, time entries, and uploaded field-work
              proofs are protected by database Row Level Security (RLS). College coordinators can
              view only students belonging to their own college.
            </li>
            <li>
              <strong>No Analytics Trackers:</strong> This application does not use third-party
              advertising or behavioural analytics trackers.
            </li>
            <li>
              <strong>Public Certificate Verification:</strong> QR verification links display only
              the student&apos;s name, college, programme, internship dates, verified hours by
              category, and issue/revocation status. Contact details are never shown publicly.
            </li>
          </ul>
          <p className="pt-2">
            <Link href="/" className="font-medium text-indigo-600 hover:underline">
              ← Back to home
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

