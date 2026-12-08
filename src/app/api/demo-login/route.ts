import { NextResponse } from 'next/server';
import { getDefaultDashboardForRole } from '@/lib/auth/rbac';
import { DEMO_COOKIE_NAME, getDemoAuthContextByEmail, isDemoMode } from '@/lib/demo/mode';

export async function POST(request: Request) {
  if (!isDemoMode()) {
    return NextResponse.json({ error: 'Demo mode is disabled when Supabase keys are configured.' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = body.email ?? 'student1@unisole.in';
  const authContext = getDemoAuthContextByEmail(email);

  if (!authContext) {
    return NextResponse.json({ error: 'Unknown demo account email.' }, { status: 404 });
  }

  const redirectTo = getDefaultDashboardForRole(authContext.profile.role);
  const response = NextResponse.json({
    ok: true,
    role: authContext.profile.role,
    redirectTo,
  });

  response.cookies.set(DEMO_COOKIE_NAME, authContext.profile.email ?? email, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}

