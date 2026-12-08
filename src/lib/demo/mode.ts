import { SEED_COLLEGES, SEED_IDS, SEED_STAFF, SEED_STUDENTS } from '../../../supabase/seed-data';
import type { AuthContext } from '@/lib/auth/session';
import type { Profile, Student, UserRole } from '@/types/database';

export const DEMO_COOKIE_NAME = 'unisole_demo_user';

export function isDemoMode(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return !url || !anonKey || anonKey === 'your-anon-key';
}

export interface DemoAccountSummary {
  email: string;
  name: string;
  role: UserRole;
  subtitle: string;
}

export const DEMO_ACCOUNTS: DemoAccountSummary[] = [
  {
    email: 'student1@unisole.in',
    name: 'Aarav Sharma',
    role: 'student',
    subtitle: 'Govt. College Sanjauli · Complete (120/120h)',
  },
  {
    email: 'student3@unisole.in',
    name: 'Rohan Negi',
    role: 'student',
    subtitle: 'Govt. College Sanjauli · On Track',
  },
  {
    email: 'mentor.1@unisole.in',
    name: 'Ananya Verma',
    role: 'mentor',
    subtitle: 'UNISOLE Mentor · 6 assigned students',
  },
  {
    email: 'coordinator.shimla@unisole.in',
    name: 'Dr. Meera Thakur',
    role: 'coordinator',
    subtitle: 'Coordinator · Govt. College Sanjauli',
  },
  {
    email: 'admin@unisole.in',
    name: 'UNISOLE Program Admin',
    role: 'admin',
    subtitle: 'All colleges & batches',
  },
];

export function getDemoAuthContextByEmail(email: string): AuthContext | null {
  const now = '2026-11-15T10:00:00.000Z';
  const normalized = email.trim().toLowerCase();

  const staff = SEED_STAFF.find((s) => s.email.toLowerCase() === normalized);
  if (staff) {
    const id = `demo-${staff.role}-${staff.email}`;
    const profile: Profile = {
      id,
      role: staff.role,
      name: staff.name,
      phone: staff.phone,
      email: staff.email,
      college_id: staff.collegeId,
      language_pref: 'en',
      onboarding_completed: true,
      created_at: now,
      updated_at: now,
    };
    return { userId: id, profile, student: null };
  }

  const studentSpec = SEED_STUDENTS.find((s) => s.email.toLowerCase() === normalized);
  if (studentSpec) {
    const id = `demo-student-${studentSpec.rollNumber}`;
    const profile: Profile = {
      id,
      role: 'student',
      name: studentSpec.name,
      phone: studentSpec.phone,
      email: studentSpec.email,
      college_id: studentSpec.collegeId,
      language_pref: 'en',
      onboarding_completed: true,
      created_at: now,
      updated_at: now,
    };
    const isComplete = studentSpec.progressProfile === 'complete';
    const student: Student = {
      id: `student-${studentSpec.rollNumber}`,
      profile_id: id,
      batch_id: studentSpec.batchId ?? SEED_IDS.batchShimlaExample,
      roll_number: studentSpec.rollNumber,
      class_name: studentSpec.className,
      subject: studentSpec.subject,
      mentor_id: `demo-mentor-${studentSpec.mentorEmail}`,
      mentor_signoff_at: isComplete ? now : null,
      coordinator_signoff_at: isComplete ? now : null,
      created_at: now,
      updated_at: now,
    };
    return { userId: id, profile, student };
  }

  return null;
}

export function getDemoCollegeName(collegeId: string | null): string {
  if (!collegeId) return 'All Colleges';
  return SEED_COLLEGES.find((c) => c.id === collegeId)?.name ?? 'College';
}

