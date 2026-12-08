-- UNISOLE Internship Tracker — Initial Database Schema
-- Migration 0001: Enums, Core Tables, Indexes, Triggers, and Hours/Completion Functions

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================

create type public.user_role as enum ('student', 'mentor', 'coordinator', 'admin');

create type public.activity_type as enum ('theory', 'practical', 'field_work');

create type public.entry_status as enum (
  'draft',
  'submitted',
  'mentor_verified',
  'coordinator_verified',
  'returned'
);

create type public.batch_status as enum ('upcoming', 'active', 'completed', 'archived');

create type public.attachment_type as enum ('photo', 'document', 'screenshot', 'certificate');

create type public.weekly_log_status as enum ('draft', 'submitted', 'mentor_reviewed');

create type public.report_chapter_status as enum (
  'draft',
  'submitted',
  'changes_requested',
  'approved'
);

create type public.document_type as enum (
  'logbook',
  'report',
  'hours_certificate',
  'completion_certificate'
);

create type public.notification_channel as enum ('in_app', 'email', 'whatsapp');

-- ============================================================================
-- 2. TABLES
-- ============================================================================

create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  district text not null,
  university text not null default 'Himachal Pradesh University',
  coordinator_name text,
  coordinator_email text,
  coordinator_phone text,
  logo_url text,
  custom_settings jsonb not null default '{
    "report_font": "Times New Roman",
    "report_font_size_pt": 12,
    "report_line_spacing": 1.5,
    "report_margins_in": {"top": 1, "right": 1, "bottom": 1, "left": 1.25},
    "logbook_extra_columns": [],
    "logbook_header_note": ""
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.programmes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text not null,
  description text,
  default_targets jsonb not null default '{
    "total_hours": 120,
    "min_theory_hours": 30,
    "min_practical_hours": 60,
    "min_field_hours": 30,
    "daily_cap_hours": 10,
    "weekly_cap_hours": 40,
    "credits": 4
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  programme_id uuid not null references public.programmes(id) on delete restrict,
  name text not null,
  start_date date not null,
  end_date date not null,
  status public.batch_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint batches_dates_valid check (end_date >= start_date)
);

create index idx_batches_college_id on public.batches(college_id);
create index idx_batches_programme_id on public.batches(programme_id);

create table public.hour_targets (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null unique references public.batches(id) on delete cascade,
  total_hours numeric(6,2) not null check (total_hours > 0),
  min_theory_hours numeric(6,2) not null default 0 check (min_theory_hours >= 0),
  min_practical_hours numeric(6,2) not null default 0 check (min_practical_hours >= 0),
  min_field_hours numeric(6,2) not null default 0 check (min_field_hours >= 0),
  daily_cap_hours numeric(4,2) not null default 10 check (daily_cap_hours > 0 and daily_cap_hours <= 24),
  weekly_cap_hours numeric(5,2) not null default 40 check (weekly_cap_hours > 0),
  credits numeric(4,1) not null default 4,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hour_targets_sum_valid check (
    min_theory_hours + min_practical_hours + min_field_hours <= total_hours
  )
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'student',
  name text not null,
  phone text,
  email text,
  college_id uuid references public.colleges(id) on delete set null,
  language_pref text not null default 'en' check (language_pref in ('en', 'hi')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_role on public.profiles(role);
create index idx_profiles_college_id on public.profiles(college_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  batch_id uuid not null references public.batches(id) on delete restrict,
  roll_number text not null,
  class_name text not null,
  subject text not null,
  mentor_id uuid references public.profiles(id) on delete set null,
  mentor_signoff_at timestamptz,
  coordinator_signoff_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch_id, roll_number)
);

create index idx_students_batch_id on public.students(batch_id);
create index idx_students_mentor_id on public.students(mentor_id);

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  activity_type public.activity_type not null,
  start_time time,
  end_time time,
  hours numeric(5,2) not null check (hours > 0 and hours <= 24),
  title text not null,
  description text not null,
  learning_outcome text not null default '',
  location text,
  status public.entry_status not null default 'submitted',
  return_reason text,
  verified_by_mentor_id uuid references public.profiles(id) on delete set null,
  mentor_verified_at timestamptz,
  verified_by_coordinator_id uuid references public.profiles(id) on delete set null,
  coordinator_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_entries_time_range_valid check (
    (start_time is null and end_time is null)
    or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

create index idx_time_entries_student_date on public.time_entries(student_id, date);
create index idx_time_entries_status on public.time_entries(status);

create table public.field_work_details (
  id uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null unique references public.time_entries(id) on delete cascade,
  organisation_or_site text not null,
  place text not null,
  latitude numeric(9,6),
  longitude numeric(9,6),
  supervisor_name text not null,
  supervisor_phone text not null,
  purpose text not null,
  observations text not null default '',
  findings text not null default '',
  supervisor_verification_token text unique,
  supervisor_verified_at timestamptz,
  supervisor_verification_method text check (supervisor_verification_method in ('link', 'otp')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  ),
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  type public.attachment_type not null default 'photo',
  caption text,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index idx_attachments_time_entry_id on public.attachments(time_entry_id);

create table public.weekly_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  week_number integer not null check (week_number >= 1),
  week_start date not null,
  week_end date not null,
  summary text not null default '',
  learning text not null default '',
  challenges text not null default '',
  mentor_remarks text,
  mentor_id uuid references public.profiles(id) on delete set null,
  status public.weekly_log_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, week_number),
  constraint weekly_logs_dates_valid check (week_end >= week_start)
);

create index idx_weekly_logs_student_id on public.weekly_logs(student_id);

create table public.report_chapters (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  chapter_key text not null,
  title text not null,
  sort_order integer not null default 0,
  content text not null default '',
  word_count integer not null default 0,
  status public.report_chapter_status not null default 'draft',
  mentor_comments text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, chapter_key)
);

create index idx_report_chapters_student_id on public.report_chapters(student_id);

create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('time_entry', 'weekly_log', 'report_chapter')),
  entity_id uuid not null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index idx_review_comments_entity on public.review_comments(entity_type, entity_id);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  type public.document_type not null,
  file_path text not null,
  verification_code text not null unique,
  revoked_at timestamptz,
  revocation_reason text,
  metadata jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now()
);

create index idx_documents_student_id on public.documents(student_id);
create index idx_documents_verification_code on public.documents(verification_code);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_log_entity on public.audit_log(entity_type, entity_id);
create index idx_audit_log_actor on public.audit_log(actor_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel public.notification_channel not null default 'in_app',
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  sent_at timestamptz not null default now(),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_unread on public.notifications(user_id, read_at);

-- ============================================================================
-- 3. TRIGGERS (updated_at, new user profile, audit log)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_colleges_updated_at before update on public.colleges
  for each row execute function public.set_updated_at();
create trigger trg_programmes_updated_at before update on public.programmes
  for each row execute function public.set_updated_at();
create trigger trg_batches_updated_at before update on public.batches
  for each row execute function public.set_updated_at();
create trigger trg_hour_targets_updated_at before update on public.hour_targets
  for each row execute function public.set_updated_at();
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_students_updated_at before update on public.students
  for each row execute function public.set_updated_at();
create trigger trg_time_entries_updated_at before update on public.time_entries
  for each row execute function public.set_updated_at();
create trigger trg_field_work_details_updated_at before update on public.field_work_details
  for each row execute function public.set_updated_at();
create trigger trg_weekly_logs_updated_at before update on public.weekly_logs
  for each row execute function public.set_updated_at();
create trigger trg_report_chapters_updated_at before update on public.report_chapters
  for each row execute function public.set_updated_at();

-- Auto-create profile on auth.users insert (safe with ON CONFLICT DO NOTHING)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, name, email, phone)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'student'),
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'Student'), '@', 1)),
    new.email,
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Reset verified entry to submitted if student edits core fields, and log to audit_log
create or replace function public.handle_time_entry_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    -- If core fields changed on a verified entry, reset to submitted
    if old.status in ('mentor_verified', 'coordinator_verified') and (
      new.date is distinct from old.date or
      new.activity_type is distinct from old.activity_type or
      new.start_time is distinct from old.start_time or
      new.end_time is distinct from old.end_time or
      new.hours is distinct from old.hours or
      new.title is distinct from old.title or
      new.description is distinct from old.description
    ) then
      new.status = 'submitted';
      new.verified_by_mentor_id = null;
      new.mentor_verified_at = null;
      new.verified_by_coordinator_id = null;
      new.coordinator_verified_at = null;
    end if;

    if new.status is distinct from old.status then
      insert into public.audit_log (actor_id, action, entity_type, entity_id, before_state, after_state)
      values (
        auth.uid(),
        'time_entry_status_change',
        'time_entry',
        new.id,
        jsonb_build_object('status', old.status, 'hours', old.hours),
        jsonb_build_object('status', new.status, 'hours', new.hours, 'return_reason', new.return_reason)
      );
    end if;
  elsif tg_op = 'DELETE' then
    insert into public.audit_log (actor_id, action, entity_type, entity_id, before_state, after_state)
    values (
      auth.uid(),
      'time_entry_deleted',
      'time_entry',
      old.id,
      jsonb_build_object('status', old.status, 'hours', old.hours, 'date', old.date),
      null
    );
  end if;
  return coalesce(new, old);
end;
$$;

create trigger trg_time_entries_audit_update
  before update on public.time_entries
  for each row execute function public.handle_time_entry_audit();

create trigger trg_time_entries_audit_delete
  after delete on public.time_entries
  for each row execute function public.handle_time_entry_audit();

-- ============================================================================
-- 4. SINGLE SOURCE OF TRUTH: HOURS & COMPLETION FUNCTIONS
-- ============================================================================

create or replace function public.compute_student_hours(p_student_id uuid)
returns table (
  theory_logged numeric,
  theory_mentor_verified numeric,
  theory_coordinator_verified numeric,
  practical_logged numeric,
  practical_mentor_verified numeric,
  practical_coordinator_verified numeric,
  field_work_logged numeric,
  field_work_mentor_verified numeric,
  field_work_coordinator_verified numeric,
  total_logged numeric,
  total_mentor_verified numeric,
  total_coordinator_verified numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(sum(hours) filter (where activity_type = 'theory' and status in ('submitted', 'mentor_verified', 'coordinator_verified')), 0) as theory_logged,
    coalesce(sum(hours) filter (where activity_type = 'theory' and status in ('mentor_verified', 'coordinator_verified')), 0) as theory_mentor_verified,
    coalesce(sum(hours) filter (where activity_type = 'theory' and status = 'coordinator_verified'), 0) as theory_coordinator_verified,

    coalesce(sum(hours) filter (where activity_type = 'practical' and status in ('submitted', 'mentor_verified', 'coordinator_verified')), 0) as practical_logged,
    coalesce(sum(hours) filter (where activity_type = 'practical' and status in ('mentor_verified', 'coordinator_verified')), 0) as practical_mentor_verified,
    coalesce(sum(hours) filter (where activity_type = 'practical' and status = 'coordinator_verified'), 0) as practical_coordinator_verified,

    coalesce(sum(hours) filter (where activity_type = 'field_work' and status in ('submitted', 'mentor_verified', 'coordinator_verified')), 0) as field_work_logged,
    coalesce(sum(hours) filter (where activity_type = 'field_work' and status in ('mentor_verified', 'coordinator_verified')), 0) as field_work_mentor_verified,
    coalesce(sum(hours) filter (where activity_type = 'field_work' and status = 'coordinator_verified'), 0) as field_work_coordinator_verified,

    coalesce(sum(hours) filter (where status in ('submitted', 'mentor_verified', 'coordinator_verified')), 0) as total_logged,
    coalesce(sum(hours) filter (where status in ('mentor_verified', 'coordinator_verified')), 0) as total_mentor_verified,
    coalesce(sum(hours) filter (where status = 'coordinator_verified'), 0) as total_coordinator_verified
  from public.time_entries
  where student_id = p_student_id;
$$;

create or replace function public.check_student_completion(p_student_id uuid)
returns table (
  is_complete boolean,
  missing_conditions text[]
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_student record;
  v_targets record;
  v_hours record;
  v_unapproved_chapters integer;
  v_total_chapters integer;
  v_missing text[] := '{}';
begin
  select * into v_student from public.students where id = p_student_id;
  if not found then
    return query select false, array['Student record not found'];
    return;
  end if;

  select ht.* into v_targets
  from public.hour_targets ht
  where ht.batch_id = v_student.batch_id;

  if not found then
    return query select false, array['Batch hour targets not configured'];
    return;
  end if;

  select * into v_hours from public.compute_student_hours(p_student_id);

  if v_hours.total_coordinator_verified < v_targets.total_hours then
    v_missing := array_append(v_missing, format('Total verified hours (%s/%s)', v_hours.total_coordinator_verified, v_targets.total_hours));
  end if;
  if v_hours.theory_coordinator_verified < v_targets.min_theory_hours then
    v_missing := array_append(v_missing, format('Theory verified hours (%s/%s)', v_hours.theory_coordinator_verified, v_targets.min_theory_hours));
  end if;
  if v_hours.practical_coordinator_verified < v_targets.min_practical_hours then
    v_missing := array_append(v_missing, format('Practical verified hours (%s/%s)', v_hours.practical_coordinator_verified, v_targets.min_practical_hours));
  end if;
  if v_hours.field_work_coordinator_verified < v_targets.min_field_hours then
    v_missing := array_append(v_missing, format('Field work verified hours (%s/%s)', v_hours.field_work_coordinator_verified, v_targets.min_field_hours));
  end if;

  select
    count(*),
    count(*) filter (where status <> 'approved')
  into v_total_chapters, v_unapproved_chapters
  from public.report_chapters
  where student_id = p_student_id;

  if v_total_chapters = 0 or v_unapproved_chapters > 0 then
    v_missing := array_append(v_missing, 'Internship report not fully approved');
  end if;

  if v_student.mentor_signoff_at is null then
    v_missing := array_append(v_missing, 'Mentor sign-off pending');
  end if;

  if v_student.coordinator_signoff_at is null then
    v_missing := array_append(v_missing, 'Coordinator sign-off pending');
  end if;

  return query select (coalesce(array_length(v_missing, 1), 0) = 0), v_missing;
end;
$$;

