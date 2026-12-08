import type { UserRole } from '@/types/database';

export const ROLE_DASHBOARD_PATH: Record<UserRole, string> = {
  student: '/student',
  mentor: '/mentor',
  coordinator: '/coordinator',
  admin: '/admin',
};

const ROUTE_ROLE_PREFIXES: Array<{ prefix: string; allowedRoles: UserRole[] }> = [
  { prefix: '/student', allowedRoles: ['student', 'admin'] },
  { prefix: '/mentor', allowedRoles: ['mentor', 'admin'] },
  { prefix: '/coordinator', allowedRoles: ['coordinator', 'admin'] },
  { prefix: '/admin', allowedRoles: ['admin'] },
];

export function getDefaultDashboardForRole(role: UserRole): string {
  return ROLE_DASHBOARD_PATH[role] ?? '/student';
}

export function canAccessRoute(pathname: string, role: UserRole): boolean {
  const matched = ROUTE_ROLE_PREFIXES.find((rule) => pathname.startsWith(rule.prefix));
  if (!matched) {
    return true;
  }
  return matched.allowedRoles.includes(role);
}

export function isProtectedRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/dashboard') ||
    ROUTE_ROLE_PREFIXES.some((rule) => pathname.startsWith(rule.prefix))
  );
}

export function hasRequiredRole(userRole: UserRole | null | undefined, allowed: UserRole[]): boolean {
  if (!userRole) return false;
  return allowed.includes(userRole);
}

