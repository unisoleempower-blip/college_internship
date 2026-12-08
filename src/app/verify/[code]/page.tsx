import QRCode from 'qrcode';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { getPublicCertificateByCode } from '@/lib/demo/platform-store';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function PublicVerifyPage(props: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await props.params;
  const cert = getPublicCertificateByCode(code);

  if (!cert) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Certificate Not Found</CardTitle>
            <CardDescription>
              No UNISOLE internship certificate matches code <code>{code}</code>.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/verify/${cert.verification_code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 160, margin: 1 });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <Card className="w-full max-w-lg">
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>UNISOLE Certificate Verification</CardTitle>
              <CardDescription>Code: {cert.verification_code}</CardDescription>
            </div>
            {cert.revoked ? (
              <Badge variant="destructive" className="gap-1">
                <ShieldAlert className="h-3.5 w-3.5" />
                Revoked
              </Badge>
            ) : (
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          {cert.revoked && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              This certificate was revoked on {cert.revoked_at?.slice(0, 10)}.
            </div>
          )}

          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <img
              src={qrDataUrl}
              alt={`QR code for ${cert.verification_code}`}
              className="h-32 w-32 rounded-lg border border-slate-200 p-1"
            />
            <dl className="grid flex-1 grid-cols-1 gap-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Student Name</dt>
                <dd className="font-semibold text-slate-900">{cert.student_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">College</dt>
                <dd className="font-medium text-slate-800">{cert.college_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Programme</dt>
                <dd className="text-slate-800">{cert.programme_name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Internship Period</dt>
                <dd className="text-slate-800">
                  {cert.start_date} to {cert.end_date}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Issue Date</dt>
                <dd className="text-slate-800">{cert.issued_at.slice(0, 10)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Verified Hours by Category
            </p>
            <div className="grid grid-cols-4 gap-2 text-center text-sm">
              <div>
                <p className="text-xs text-slate-500">Theory</p>
                <p className="font-bold text-slate-900">{cert.theory_hours}h</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Practical</p>
                <p className="font-bold text-slate-900">{cert.practical_hours}h</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Field Work</p>
                <p className="font-bold text-slate-900">{cert.field_work_hours}h</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <p className="font-bold text-indigo-700">{cert.total_hours}h</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

