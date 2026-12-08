-- Migration 0005: College Streams / Branches (B.Com, BCA, B.Sc. Non-Medical, B.Sc. Medical, BBA)

create table if not exists public.college_streams (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  code text not null,
  created_at timestamptz not null default now(),
  unique (college_id, name)
);

create index if not exists idx_college_streams_college on public.college_streams(college_id);

alter table public.students
  add column if not exists stream_id uuid references public.college_streams(id) on delete set null;

alter table public.college_streams enable row level security;

create policy "college_streams_select_scoped"
  on public.college_streams for select to authenticated
  using (
    public.is_admin()
    or public.current_user_role() = 'mentor'
    or college_id = public.current_user_college_id()
  );

create policy "college_streams_admin_all"
  on public.college_streams for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

