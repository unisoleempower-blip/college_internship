import { describe, expect, it } from 'vitest';
import {
  canAccessRoute,
  getDefaultDashboardForRole,
  hasRequiredRole,
  isProtectedRoute,
} from '@/lib/auth/rbac';

describe('RBAC route and role guards', () => {
  it('maps each role to its default dashboard', () => {
    expect(getDefaultDashboardForRole('student')).toBe('/student');
    expect(getDefaultDashboardForRole('mentor')).toBe('/mentor');
    expect(getDefaultDashboardForRole('coordinator')).toBe('/coordinator');
    expect(getDefaultDashboardForRole('admin')).toBe('/admin');
  });

  it('enforces strict role isolation on protected prefixes', () => {
    expect(canAccessRoute('/student', 'student')).toBe(true);
    expect(canAccessRoute('/student', 'mentor')).toBe(false);
    expect(canAccessRoute('/mentor', 'student')).toBe(false);
    expect(canAccessRoute('/coordinator', 'mentor')).toBe(false);
    expect(canAccessRoute('/coordinator', 'coordinator')).toBe(true);
    expect(canAccessRoute('/admin', 'coordinator')).toBe(false);
    expect(canAccessRoute('/admin', 'admin')).toBe(true);
    expect(canAccessRoute('/student', 'admin')).toBe(true);
  });

  it('identifies protected and public routes accurately', () => {
    expect(isProtectedRoute('/student')).toBe(true);
    expect(isProtectedRoute('/mentor/queue')).toBe(true);
    expect(isProtectedRoute('/coordinator')).toBe(true);
    expect(isProtectedRoute('/admin')).toBe(true);
    expect(isProtectedRoute('/dashboard')).toBe(true);
    expect(isProtectedRoute('/login')).toBe(false);
    expect(isProtectedRoute('/privacy')).toBe(false);
    expect(isProtectedRoute('/verify/ABC123')).toBe(false);
  });

  it('checks allowed roles cleanly', () => {
    expect(hasRequiredRole('coordinator', ['coordinator', 'admin'])).toBe(true);
    expect(hasRequiredRole('student', ['coordinator', 'admin'])).toBe(false);
    expect(hasRequiredRole(null, ['student'])).toBe(false);
  });
});

