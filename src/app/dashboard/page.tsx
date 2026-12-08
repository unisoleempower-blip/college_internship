import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth/session';
import { getDefaultDashboardForRole } from '@/lib/auth/rbac';

export default async function DashboardRedirectPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect('/login');
  }
  redirect(getDefaultDashboardForRole(ctx.profile.role));
}

