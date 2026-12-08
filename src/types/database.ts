export type UserRole = 'student' | 'mentor' | 'coordinator' | 'admin';

export type ActivityType = 'theory' | 'practical' | 'field_work';

export type EntryStatus =
  | 'draft'
  | 'submitted'
  | 'mentor_verified'
  | 'coordinator_verified'
  | 'returned';

export type BatchStatus = 'upcoming' | 'active' | 'completed' | 'archived';

export type AttachmentType = 'photo' | 'document' | 'screenshot' | 'certificate';

export type WeeklyLogStatus = 'draft' | 'submitted' | 'mentor_reviewed';

export type ReportChapterStatus = 'draft' | 'submitted' | 'changes_requested' | 'approved';

export type DocumentType =
  | 'logbook'
  | 'report'
  | 'hours_certificate'
  | 'completion_certificate';

export type NotificationChannel = 'in_app' | 'email' | 'whatsapp';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export type ChecklistStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'returned';

export type CollegeReportDecision = 'completed' | 'not_completed' | 'extension_needed';

export interface CollegeRules {
  duration_weeks: number;
  credits: number;
  total_hours: number;
  min_theory_hours: number;
  min_practical_hours: number;
  min_field_hours: number;
  daily_cap_hours: number;
  weekly_cap_hours: number;
}

export interface CollegeSettings {
  report_font: string;
  report_font_size_pt: number;
  report_line_spacing: number;
  report_margins_in: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  logbook_extra_columns: string[];
  logbook_header_note: string;
}

export interface College {
  id: string;
  name: string;
  code: string;
  district: string;
  university: string;
  address?: string | null;
  registration_code?: string | null;
  code_active?: boolean;
  approval_document_path?: string | null;
  rules?: CollegeRules;
  coordinator_name: string | null;
  coordinator_email: string | null;
  coordinator_phone: string | null;
  logo_url: string | null;
  custom_settings: CollegeSettings;
  created_at: string;
  updated_at: string;
}

export interface Programme {
  id: string;
  name: string;
  domain: string;
  description: string | null;
  default_targets: {
    total_hours: number;
    min_theory_hours: number;
    min_practical_hours: number;
    min_field_hours: number;
    daily_cap_hours: number;
    weekly_cap_hours: number;
    credits: number;
  };
  created_at: string;
  updated_at: string;
}

export interface Batch {
  id: string;
  college_id: string;
  programme_id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: BatchStatus;
  created_at: string;
  updated_at: string;
}

export interface HourTarget {
  id: string;
  batch_id: string;
  total_hours: number;
  min_theory_hours: number;
  min_practical_hours: number;
  min_field_hours: number;
  daily_cap_hours: number;
  weekly_cap_hours: number;
  credits: number;
  is_example: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  name: string;
  phone: string | null;
  email: string | null;
  college_id: string | null;
  language_pref: 'en' | 'hi';
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface CollegeStream {
  id: string;
  college_id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface Student {
  id: string;
  profile_id: string;
  college_id?: string | null;
  stream_id?: string | null;
  batch_id: string;
  roll_number: string;
  class_name: string;
  subject: string;
  mentor_id: string | null;
  registration_status?: RegistrationStatus;
  mentor_signoff_at: string | null;
  coordinator_signoff_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimeEntry {
  id: string;
  student_id: string;
  date: string;
  activity_type: ActivityType;
  start_time: string | null;
  end_time: string | null;
  hours: number;
  title: string;
  description: string;
  learning_outcome: string;
  location: string | null;
  status: EntryStatus;
  return_reason: string | null;
  verified_by_mentor_id: string | null;
  mentor_verified_at: string | null;
  verified_by_coordinator_id: string | null;
  coordinator_verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FieldWorkDetail {
  id: string;
  time_entry_id: string;
  organisation_or_site: string;
  place: string;
  latitude: number | null;
  longitude: number | null;
  supervisor_name: string;
  supervisor_phone: string;
  purpose: string;
  observations: string;
  findings: string;
  supervisor_verification_token: string | null;
  supervisor_verified_at: string | null;
  supervisor_verification_method: 'link' | 'otp' | null;
  created_at: string;
  updated_at: string;
}

export interface StudentHoursSummary {
  theory_logged: number;
  theory_mentor_verified: number;
  theory_coordinator_verified: number;
  practical_logged: number;
  practical_mentor_verified: number;
  practical_coordinator_verified: number;
  field_work_logged: number;
  field_work_mentor_verified: number;
  field_work_coordinator_verified: number;
  total_logged: number;
  total_mentor_verified: number;
  total_coordinator_verified: number;
}

export interface CompletionCheckResult {
  is_complete: boolean;
  missing_conditions: string[];
}

export interface Registration {
  id: string;
  college_id: string;
  profile_id: string | null;
  full_name: string;
  roll_number: string;
  class_year: string;
  subject_stream: string;
  phone: string;
  email: string;
  phone_verified_at: string | null;
  declaration_accepted: boolean;
  declaration_typed_name: string;
  declaration_date: string;
  status: RegistrationStatus;
  decided_by: string | null;
  decided_at: string | null;
  rejection_reason: string | null;
  assigned_batch_id: string | null;
  assigned_mentor_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentChecklistItem {
  id: string;
  student_id: string;
  college_id: string;
  item_number: number;
  document_key: string;
  title: string;
  created_by_role: string;
  reviewed_by_role: string;
  status: ChecklistStatus;
  version: number;
  reviewer_id: string | null;
  comments: string | null;
  file_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportChapter {
  id: string;
  student_id: string;
  chapter_key: string;
  title: string;
  sort_order: number;
  content: string;
  word_count: number;
  status: ReportChapterStatus;
  mentor_comments: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface CollegeReport {
  id: string;
  student_id: string;
  college_id: string;
  attendance_pct: number;
  assignment_summary: string;
  mentor_remark: string;
  recommended_grade: string;
  decision: CollegeReportDecision | null;
  coordinator_remarks: string | null;
  verification_code: string;
  generated_at: string;
  updated_at: string;
}

export interface CertificateRecord {
  id: string;
  student_id: string;
  college_id: string;
  type: 'hours_certificate' | 'completion_certificate';
  verification_code: string;
  student_name: string;
  college_name: string;
  programme_name: string;
  start_date: string;
  end_date: string;
  theory_hours: number;
  practical_hours: number;
  field_work_hours: number;
  total_hours: number;
  issued_at: string;
  revoked_at: string | null;
  revocation_reason: string | null;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  created_at: string;
}

