import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { canAccessRoute, getDefaultDashboardForRole, isProtectedRoute } from '@/lib/auth/rbac';
import { DEMO_COOKIE_NAME, getDemoAuthContextByEmail, isDemoMode } from '@/lib/demo/mode';
import type { UserRole } from '@/types/database';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  if (isDemoMode()) {
    const demoEmail = request.cookies.get(DEMO_COOKIE_NAME)?.value;
    const demoAuth = demoEmail ? getDemoAuthContextByEmail(demoEmail) : null;

    if (!demoAuth && isProtectedRoute(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      demoAuth &&
      (isProtectedRoute(pathname) || pathname === '/login' || pathname === '/register')
    ) {
      const role = demoAuth.profile.role;
      if (pathname === '/login' || pathname === '/register' || pathname === '/dashboard') {
        const targetUrl = request.nextUrl.clone();
        targetUrl.pathname = getDefaultDashboardForRole(role);
        return NextResponse.redirect(targetUrl);
      }

      if (!canAccessRoute(pathname, role)) {
        const targetUrl = request.nextUrl.clone();
        targetUrl.pathname = getDefaultDashboardForRole(role);
        return NextResponse.redirect(targetUrl);
      }
    }

    return response;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isProtectedRoute(pathname) || pathname === '/login' || pathname === '/register')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = (profile?.role as UserRole | undefined) ?? 'student';

    if (pathname === '/login' || pathname === '/register' || pathname === '/dashboard') {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = getDefaultDashboardForRole(role);
      return NextResponse.redirect(targetUrl);
    }

    if (!canAccessRoute(pathname, role)) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = getDefaultDashboardForRole(role);
      return NextResponse.redirect(targetUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
