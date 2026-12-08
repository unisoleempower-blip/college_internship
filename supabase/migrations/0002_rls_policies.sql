-- UNISOLE Internship Tracker — Row Level Security Policies
-- Migration 0002: Strict RBAC & College Isolation at the Database Layer

-- Helper functions (security definer to avoid recursive RLS lookups)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_college_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select college_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_student_owner(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id and s.profile_id = auth.uid()
  );
$$;

create or replace function public.is_mentor_of_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id and s.mentor_id = auth.uid()
  );
$$;

create or replace function public.is_coordinator_of_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.students s
    join public.batches b on b.id = s.batch_id
    where s.id = p_student_id
      and public.current_user_role() = 'coordinator'
      and b.college_id = public.current_user_college_id()
  );
$$;

-- Enable RLS on all tables
alter table public.colleges enable row level security;
alter table public.programmes enable row level security;
alter table public.batches enable row level security;
alter table public.hour_targets enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.time_entries enable row level security;
alter table public.field_work_details enable row level security;
alter table public.attachments enable row level security;
alter table public.weekly_logs enable row level security;
alter table public.report_chapters enable row level security;
alter table public.review_comments enable row level security;
alter table public.documents enable row level security;
alter table public.audit_log enable row level security;
alter table public.notifications enable row level security;

-- ============================================================================
-- COLLEGES
-- ============================================================================
create policy "colleges_select_authenticated"
  on public.colleges for select to authenticated
  using (
    public.is_admin()
    or public.current_user_role() = 'mentor'
    or id = public.current_user_college_id()
  );

create policy "colleges_admin_all"
  on public.colleges for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- PROGRAMMES
-- ============================================================================
create policy "programmes_select_authenticated"
  on public.programmes for select to authenticated
  using (true);

create policy "programmes_admin_all"
  on public.programmes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- BATCHES & HOUR TARGETS
-- ============================================================================
create policy "batches_select_scoped"
  on public.batches for select to authenticated
  using (
    public.is_admin()
    or public.current_user_role() = 'mentor'
    or college_id = public.current_user_college_id()
  );

create policy "batches_admin_all"
  on public.batches for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "hour_targets_select_scoped"
  on public.hour_targets for select to authenticated
  using (
    exists (
      select 1 from public.batches b
      where b.id = batch_id and (
        public.is_admin()
        or public.current_user_role() = 'mentor'
        or b.college_id = public.current_user_college_id()
      )
    )
  );

create policy "hour_targets_admin_all"
  on public.hour_targets for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- PROFILES
-- ============================================================================
create policy "profiles_select_scoped"
  on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
    or (public.current_user_role() = 'mentor' and exists (
      select 1 from public.students s where s.profile_id = profiles.id and s.mentor_id = auth.uid()
    ))
    or (public.current_user_role() = 'student' and exists (
      select 1 from public.students s where s.profile_id = auth.uid() and s.mentor_id = profiles.id
    ))
  );

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ============================================================================
-- STUDENTS
-- ============================================================================
create policy "students_select_scoped"
  on public.students for select to authenticated
  using (
    public.is_admin()
    or profile_id = auth.uid()
    or mentor_id = auth.uid()
    or public.is_coordinator_of_student(id)
  );

create policy "students_admin_all"
  on public.students for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "students_mentor_signoff_update"
  on public.students for update to authenticated
  using (mentor_id = auth.uid() or public.is_coordinator_of_student(id))
  with check (mentor_id = auth.uid() or public.is_coordinator_of_student(id));

-- ============================================================================
-- TIME ENTRIES
-- ============================================================================
create policy "time_entries_select_scoped"
  on public.time_entries for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  );

create policy "time_entries_student_insert"
  on public.time_entries for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.is_student_owner(student_id)
      and status in ('draft', 'submitted')
      and verified_by_mentor_id is null
      and verified_by_coordinator_id is null
    )
  );

create policy "time_entries_student_update"
  on public.time_entries for update to authenticated
  using (public.is_student_owner(student_id))
  with check (
    public.is_student_owner(student_id)
    and status in ('draft', 'submitted')
  );

create policy "time_entries_student_delete"
  on public.time_entries for delete to authenticated
  using (
    public.is_admin()
    or (public.is_student_owner(student_id) and status in ('draft', 'returned', 'submitted'))
  );

create policy "time_entries_mentor_coordinator_update"
  on public.time_entries for update to authenticated
  using (
    public.is_admin()
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  )
  with check (
    public.is_admin()
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  );

-- ============================================================================
-- FIELD WORK DETAILS & ATTACHMENTS
-- ============================================================================
create policy "field_work_select_scoped"
  on public.field_work_details for select to authenticated
  using (
    exists (
      select 1 from public.time_entries te
      where te.id = time_entry_id and (
        public.is_admin()
        or public.is_student_owner(te.student_id)
        or public.is_mentor_of_student(te.student_id)
        or public.is_coordinator_of_student(te.student_id)
      )
    )
  );

create policy "field_work_student_write"
  on public.field_work_details for all to authenticated
  using (
    exists (
      select 1 from public.time_entries te
      where te.id = time_entry_id and (public.is_admin() or public.is_student_owner(te.student_id))
    )
  )
  with check (
    exists (
      select 1 from public.time_entries te
      where te.id = time_entry_id and (public.is_admin() or public.is_student_owner(te.student_id))
    )
  );

create policy "attachments_select_scoped"
  on public.attachments for select to authenticated
  using (
    exists (
      select 1 from public.time_entries te
      where te.id = time_entry_id and (
        public.is_admin()
        or public.is_student_owner(te.student_id)
        or public.is_mentor_of_student(te.student_id)
        or public.is_coordinator_of_student(te.student_id)
      )
    )
  );

create policy "attachments_student_write"
  on public.attachments for all to authenticated
  using (
    public.is_admin()
    or uploaded_by = auth.uid()
  )
  with check (
    public.is_admin()
    or uploaded_by = auth.uid()
  );

-- ============================================================================
-- WEEKLY LOGS & REPORT CHAPTERS
-- ============================================================================
create policy "weekly_logs_select_scoped"
  on public.weekly_logs for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  );

create policy "weekly_logs_write_scoped"
  on public.weekly_logs for all to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
  )
  with check (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
  );

create policy "report_chapters_select_scoped"
  on public.report_chapters for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  );

create policy "report_chapters_write_scoped"
  on public.report_chapters for all to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
  )
  with check (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
  );

-- ============================================================================
-- REVIEW COMMENTS, DOCUMENTS, AUDIT LOG, NOTIFICATIONS
-- ============================================================================
create policy "review_comments_select_authenticated"
  on public.review_comments for select to authenticated
  using (true);

create policy "review_comments_insert_own"
  on public.review_comments for insert to authenticated
  with check (author_id = auth.uid());

create policy "documents_select_scoped"
  on public.documents for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or public.is_coordinator_of_student(student_id)
  );

create policy "documents_admin_write"
  on public.documents for all to authenticated
  using (public.is_admin() or public.is_student_owner(student_id))
  with check (public.is_admin() or public.is_student_owner(student_id));

create policy "audit_log_select_admin_or_coordinator"
  on public.audit_log for select to authenticated
  using (public.is_admin() or actor_id = auth.uid());

create policy "audit_log_insert_authenticated"
  on public.audit_log for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

create policy "notifications_own"
  on public.notifications for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

