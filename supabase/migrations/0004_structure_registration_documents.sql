-- Build Prompt 2: Structure, Registration, Document Checklist, College & Batch Reports
-- Migration 0004

-- ============================================================================
-- 1. NEW ENUMS
-- ============================================================================

create type public.registration_status as enum ('pending', 'approved', 'rejected');

create type public.checklist_status as enum (
  'not_started',
  'in_progress',
  'submitted',
  'under_review',
  'approved',
  'returned'
);

create type public.college_report_decision as enum (
  'completed',
  'not_completed',
  'extension_needed'
);

-- ============================================================================
-- 2. ALTER COLLEGES & STUDENTS
-- ============================================================================

alter table public.colleges
  add column if not exists address text,
  add column if not exists registration_code text unique,
  add column if not exists code_active boolean not null default true,
  add column if not exists approval_document_path text,
  add column if not exists rules jsonb not null default '{
    "duration_weeks": 12,
    "credits": 4,
    "total_hours": 120,
    "min_theory_hours": 30,
    "min_practical_hours": 60,
    "min_field_hours": 30,
    "daily_cap_hours": 10,
    "weekly_cap_hours": 40
  }'::jsonb;

alter table public.students
  add column if not exists college_id uuid references public.colleges(id) on delete cascade,
  add column if not exists registration_status public.registration_status not null default 'approved';

create index if not exists idx_students_college_id on public.students(college_id);

-- ============================================================================
-- 3. REGISTRATIONS & PARTICIPATION DECLARATIONS
-- ============================================================================

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  roll_number text not null,
  class_year text not null,
  subject_stream text not null,
  phone text not null,
  email text not null,
  phone_verified_at timestamptz,
  declaration_accepted boolean not null default false check (declaration_accepted = true),
  declaration_typed_name text not null,
  declaration_date date not null,
  status public.registration_status not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  rejection_reason text,
  assigned_batch_id uuid references public.batches(id) on delete set null,
  assigned_mentor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (college_id, roll_number)
);

create index idx_registrations_college_status on public.registrations(college_id, status);

create table public.participation_declarations (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  typed_name text not null,
  declared_date date not null,
  accepted boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. 10-ITEM DOCUMENT CHECKLIST
-- ============================================================================

create table public.document_checklist_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  item_number integer not null check (item_number between 1 and 10),
  document_key text not null,
  title text not null,
  created_by_role text not null,
  reviewed_by_role text not null,
  status public.checklist_status not null default 'not_started',
  version integer not null default 1,
  reviewer_id uuid references public.profiles(id) on delete set null,
  comments text,
  file_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, item_number)
);

create index idx_checklist_student on public.document_checklist_items(student_id);
create index idx_checklist_college on public.document_checklist_items(college_id);

-- ============================================================================
-- 5. COLLEGE REPORTS & BATCH REPORTS
-- ============================================================================

create table public.college_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.students(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  summary_data jsonb not null default '{}'::jsonb,
  attendance_pct numeric(5,2) not null default 0,
  assignment_summary text not null default '',
  mentor_remark text not null default '',
  recommended_grade text not null default '',
  decision public.college_report_decision,
  coordinator_remarks text,
  verification_code text not null unique,
  generated_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_college_reports_college on public.college_reports(college_id);

create table public.batch_reports (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  college_id uuid not null references public.colleges(id) on delete cascade,
  generated_by uuid references public.profiles(id) on delete set null,
  summary_data jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now()
);

create index idx_batch_reports_college on public.batch_reports(college_id);

-- ============================================================================
-- 6. TRIGGERS (auto-create 10 checklist items on student approval, updated_at)
-- ============================================================================

create trigger trg_registrations_updated_at before update on public.registrations
  for each row execute function public.set_updated_at();
create trigger trg_checklist_updated_at before update on public.document_checklist_items
  for each row execute function public.set_updated_at();
create trigger trg_college_reports_updated_at before update on public.college_reports
  for each row execute function public.set_updated_at();

create or replace function public.create_default_checklist_for_student(p_student_id uuid, p_college_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.document_checklist_items (student_id, college_id, item_number, document_key, title, created_by_role, reviewed_by_role, status)
  values
    (p_student_id, p_college_id, 1, 'registration_declaration', 'Registration form and voluntary participation declaration', 'Student', 'Coordinator', 'approved'),
    (p_student_id, p_college_id, 2, 'logbook', 'Logbook', 'Student', 'Mentor, then Coordinator', 'not_started'),
    (p_student_id, p_college_id, 3, 'field_work_record', 'Field-work record (with proof)', 'Student', 'Mentor and Field Supervisor', 'not_started'),
    (p_student_id, p_college_id, 4, 'internship_report', 'Internship report', 'Student', 'Mentor, then Coordinator', 'not_started'),
    (p_student_id, p_college_id, 5, 'college_report', 'College report', 'System + Mentor', 'Coordinator', 'not_started'),
    (p_student_id, p_college_id, 6, 'hours_summary', 'Hours summary (theory, practical, field work)', 'System', 'Mentor, then Coordinator', 'not_started'),
    (p_student_id, p_college_id, 7, 'assignments_projects', 'Assignment and project submissions', 'Student', 'Mentor', 'not_started'),
    (p_student_id, p_college_id, 8, 'attendance_record', 'Attendance and session record', 'System', 'Mentor', 'not_started'),
    (p_student_id, p_college_id, 9, 'viva_presentation', 'Final presentation and viva record', 'Coordinator / Committee', 'College', 'not_started'),
    (p_student_id, p_college_id, 10, 'certificates', 'Completion certificate and hours certificate', 'System', 'Admin (issue), Public QR', 'not_started')
  on conflict (student_id, item_number) do nothing;
end;
$$;

-- Block time_entries insert if student registration is not approved
create or replace function public.enforce_approved_student_for_entry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.registration_status;
begin
  select registration_status into v_status from public.students where id = new.student_id;
  if v_status is distinct from 'approved' then
    raise exception 'Student registration is not approved yet.';
  end if;
  return new;
end;
$$;

create trigger trg_time_entries_require_approved
  before insert on public.time_entries
  for each row execute function public.enforce_approved_student_for_entry();

-- ============================================================================
-- 7. ROW LEVEL SECURITY FOR NEW TABLES (STRICT COLLEGE TENANT ISOLATION)
-- ============================================================================

alter table public.registrations enable row level security;
alter table public.participation_declarations enable row level security;
alter table public.document_checklist_items enable row level security;
alter table public.college_reports enable row level security;
alter table public.batch_reports enable row level security;

create policy "registrations_select_scoped"
  on public.registrations for select to authenticated
  using (
    public.is_admin()
    or profile_id = auth.uid()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "registrations_insert_student"
  on public.registrations for insert to authenticated
  with check (profile_id = auth.uid() or public.is_admin());

create policy "registrations_update_coordinator_admin"
  on public.registrations for update to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "declarations_select_scoped"
  on public.participation_declarations for select to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
    or exists (select 1 from public.registrations r where r.id = registration_id and r.profile_id = auth.uid())
  );

create policy "checklist_select_scoped"
  on public.document_checklist_items for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "checklist_write_scoped"
  on public.document_checklist_items for all to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  )
  with check (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "college_reports_select_scoped"
  on public.college_reports for select to authenticated
  using (
    public.is_admin()
    or public.is_student_owner(student_id)
    or public.is_mentor_of_student(student_id)
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "college_reports_write_coord_admin"
  on public.college_reports for all to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  )
  with check (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

create policy "batch_reports_select_scoped"
  on public.batch_reports for select to authenticated
  using (
    public.is_admin()
    or (public.current_user_role() = 'coordinator' and college_id = public.current_user_college_id())
  );

