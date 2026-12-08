'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { UserRole } from '@/types/database';

interface AppHeaderProps {
  userName: string;
  role: UserRole;
}

export function AppHeader({ userName, role }: AppHeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    await fetch('/api/demo-logout', { method: 'POST' }).catch(() => {});
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (anonKey && anonKey !== 'your-anon-key') {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href={`/${role}`} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            U
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">UNISOLE Internship Tracker</p>
            <p className="text-xs text-slate-500">NEP 2020 Logbook &amp; Hours</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">{userName}</p>
          </div>
          <Badge variant="default" className="capitalize">
            {role}
          </Badge>
          <Button variant="ghost" size="sm" onClick={handleSignOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

