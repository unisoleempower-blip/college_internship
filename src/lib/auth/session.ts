import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { hasRequiredRole } from '@/lib/auth/rbac';
import { DEMO_COOKIE_NAME, getDemoAuthContextByEmail, isDemoMode } from '@/lib/demo/mode';
import type { Profile, Student, UserRole } from '@/types/database';

export interface AuthContext {
  userId: string;
  profile: Profile;
  student: Student | null;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  if (isDemoMode()) {
    const cookieStore = await cookies();
    const demoEmail = cookieStore.get(DEMO_COOKIE_NAME)?.value;
    if (!demoEmail) return null;
    return getDemoAuthContextByEmail(demoEmail);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return null;
  }

  let student: Student | null = null;
  if (profile.role === 'student') {
    const { data: studentRow } = await supabase
      .from('students')
      .select('*')
      .eq('profile_id', user.id)
      .single();
    student = (studentRow as Student | null) ?? null;
  }

  return {
    userId: user.id,
    profile: profile as Profile,
    student,
  };
}

export async function requireApiRole(
  allowedRoles: UserRole[]
): Promise<{ context: AuthContext; errorResponse: null } | { context: null; errorResponse: NextResponse }> {
  const context = await getAuthContext();
  if (!context) {
    return {
      context: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  if (!hasRequiredRole(context.profile.role, allowedRoles)) {
    return {
      context: null,
      errorResponse: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  return { context, errorResponse: null };
}

