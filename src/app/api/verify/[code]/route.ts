import { NextResponse } from 'next/server';
import { getPublicCertificateByCode } from '@/lib/demo/platform-store';

export async function GET(
  _request: Request,
  routeCtx: { params: Promise<{ code: string }> }
) {
  const { code } = await routeCtx.params;
  const cert = getPublicCertificateByCode(code);
  if (!cert) {
    return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
  }
  return NextResponse.json({ certificate: cert });
}

