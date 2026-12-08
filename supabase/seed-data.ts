import type { ActivityType, CollegeRules, EntryStatus, UserRole } from '../src/types/database';

export interface SeedCollege {
  id: string;
  name: string;
  code: string;
  district: string;
  university: string;
  address: string;
  logo_url: string | null;
  registration_code: string;
  code_active: boolean;
  coordinator_name: string;
  coordinator_email: string;
  coordinator_phone: string;
  rules: CollegeRules;
}

export interface SeedStream {
  id: string;
  college_id: string;
  name: string;
  code: string;
}

export interface SeedUser {
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  name: string;
  collegeId: string | null;
}

export type StudentProgressProfile = 'complete' | 'on_track' | 'at_risk' | 'behind';

export interface SeedStudentSpec {
  email: string;
  phone: string;
  name: string;
  rollNumber: string;
  className: string;
  subject: string;
  streamId?: string;
  collegeId: string;
  batchId: string;
  mentorEmail: string;
  progressProfile: StudentProgressProfile;
}

export const SEED_IDS = {
  collegeSarkaghat: '11111111-1111-4111-8111-111111111100',
  collegeShimla: '11111111-1111-4111-8111-111111111101',
  collegeDharamshala: '11111111-1111-4111-8111-111111111102',
  programmeAi: '22222222-2222-4222-8222-222222222201',
  batchSarkaghat: '33333333-3333-4333-8333-333333333300',
  batchShimlaExample: '33333333-3333-4333-8333-333333333301',
  batchDharamshala: '33333333-3333-4333-8333-333333333302',
  streamSkgBcom: '44444444-4444-4444-8444-444444444401',
  streamSkgBca: '44444444-4444-4444-8444-444444444402',
  streamSkgBscNm: '44444444-4444-4444-8444-444444444403',
  streamSkgBscMed: '44444444-4444-4444-8444-444444444404',
  streamSkgBba: '44444444-4444-4444-8444-444444444405',
} as const;

export const SEED_COLLEGES: SeedCollege[] = [
  {
    id: SEED_IDS.collegeSarkaghat,
    name: 'Rabindranath Tagore Govt. Degree College, Sarkaghat',
    code: 'RTGDC-SKG',
    district: 'Mandi',
    university: 'Sardar Patel University, Mandi',
    address: 'Sarkaghat, District Mandi, Himachal Pradesh 175024',
    logo_url: '/colleges/sarkaghat-logo.png',
    registration_code: 'UNI-SKG1',
    code_active: true,
    coordinator_name: 'Prof. Suresh Kumar Sharma',
    coordinator_email: 'coordinator.sarkaghat@unisole.in',
    coordinator_phone: '+919816000100',
    rules: {
      duration_weeks: 12,
      credits: 4,
      total_hours: 120,
      min_theory_hours: 30,
      min_practical_hours: 60,
      min_field_hours: 30,
      daily_cap_hours: 10,
      weekly_cap_hours: 40,
    },
  },
  {
    id: SEED_IDS.collegeShimla,
    name: 'Centre of Excellence, Govt. College Sanjauli',
    code: 'GCS-SML',
    district: 'Shimla',
    university: 'Himachal Pradesh University',
    address: 'Sanjauli, Shimla, Himachal Pradesh 171006',
    logo_url: null,
    registration_code: 'UNI-SML1',
    code_active: true,
    coordinator_name: 'Dr. Meera Thakur',
    coordinator_email: 'coordinator.shimla@unisole.in',
    coordinator_phone: '+919816000101',
    rules: {
      duration_weeks: 12,
      credits: 4,
      total_hours: 120,
      min_theory_hours: 30,
      min_practical_hours: 60,
      min_field_hours: 30,
      daily_cap_hours: 10,
      weekly_cap_hours: 40,
    },
  },
  {
    id: SEED_IDS.collegeDharamshala,
    name: 'Govt. Degree College Dharamshala',
    code: 'GCD-KGR',
    district: 'Kangra',
    university: 'Himachal Pradesh University',
    address: 'Dharamshala, Kangra, Himachal Pradesh 176215',
    logo_url: null,
    registration_code: 'UNI-DHR2',
    code_active: true,
    coordinator_name: 'Prof. Rajesh Katoch',
    coordinator_email: 'coordinator.dharamshala@unisole.in',
    coordinator_phone: '+919816000102',
    rules: {
      duration_weeks: 15,
      credits: 5,
      total_hours: 150,
      min_theory_hours: 40,
      min_practical_hours: 70,
      min_field_hours: 40,
      daily_cap_hours: 10,
      weekly_cap_hours: 40,
    },
  },
];

export const SEED_STREAMS: SeedStream[] = [
  { id: SEED_IDS.streamSkgBcom, college_id: SEED_IDS.collegeSarkaghat, name: 'B.Com', code: 'BCOM' },
  { id: SEED_IDS.streamSkgBca, college_id: SEED_IDS.collegeSarkaghat, name: 'BCA', code: 'BCA' },
  { id: SEED_IDS.streamSkgBscNm, college_id: SEED_IDS.collegeSarkaghat, name: 'B.Sc. Non-Medical', code: 'BSC-NM' },
  { id: SEED_IDS.streamSkgBscMed, college_id: SEED_IDS.collegeSarkaghat, name: 'B.Sc. Medical', code: 'BSC-MED' },
  { id: SEED_IDS.streamSkgBba, college_id: SEED_IDS.collegeSarkaghat, name: 'BBA', code: 'BBA' },
];

export const SEED_STAFF: SeedUser[] = [
  {
    email: 'admin@unisole.in',
    phone: '+919816000001',
    password: 'Password@123',
    role: 'admin',
    name: 'UNISOLE Program Admin',
    collegeId: null,
  },
  {
    email: 'mentor.1@unisole.in',
    phone: '+919816000201',
    password: 'Password@123',
    role: 'mentor',
    name: 'Ananya Verma (UNISOLE Mentor)',
    collegeId: null,
  },
  {
    email: 'mentor.2@unisole.in',
    phone: '+919816000202',
    password: 'Password@123',
    role: 'mentor',
    name: 'Vikram Rana (UNISOLE Mentor)',
    collegeId: null,
  },
  {
    email: 'coordinator.shimla@unisole.in',
    phone: '+919816000101',
    password: 'Password@123',
    role: 'coordinator',
    name: 'Dr. Meera Thakur',
    collegeId: SEED_IDS.collegeShimla,
  },
  {
    email: 'coordinator.dharamshala@unisole.in',
    phone: '+919816000102',
    password: 'Password@123',
    role: 'coordinator',
    name: 'Prof. Rajesh Katoch',
    collegeId: SEED_IDS.collegeDharamshala,
  },
];

export const SEED_STUDENTS: SeedStudentSpec[] = [
  // Rabindranath Tagore Govt. Degree College, Sarkaghat (5 Streams)
  {
    email: 'skg.bcom1@unisole.in',
    phone: '+919816200001',
    name: 'Abhishek Thakur',
    rollNumber: 'SKG-BCOM-01',
    className: 'B.Com. 3rd Year',
    subject: 'B.Com',
    streamId: SEED_IDS.streamSkgBcom,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'complete',
  },
  {
    email: 'skg.bcom2@unisole.in',
    phone: '+919816200002',
    name: 'Pallavi Devi',
    rollNumber: 'SKG-BCOM-02',
    className: 'B.Com. 3rd Year',
    subject: 'B.Com',
    streamId: SEED_IDS.streamSkgBcom,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'skg.bca1@unisole.in',
    phone: '+919816200003',
    name: 'Nikhil Sharma',
    rollNumber: 'SKG-BCA-01',
    className: 'BCA 3rd Year',
    subject: 'BCA',
    streamId: SEED_IDS.streamSkgBca,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'complete',
  },
  {
    email: 'skg.bca2@unisole.in',
    phone: '+919816200004',
    name: 'Kritika Verma',
    rollNumber: 'SKG-BCA-02',
    className: 'BCA 3rd Year',
    subject: 'BCA',
    streamId: SEED_IDS.streamSkgBca,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'skg.bscnm1@unisole.in',
    phone: '+919816200005',
    name: 'Saurabh Guleria',
    rollNumber: 'SKG-NM-01',
    className: 'B.Sc. Non-Medical 3rd Year',
    subject: 'B.Sc. Non-Medical',
    streamId: SEED_IDS.streamSkgBscNm,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'skg.bscmed1@unisole.in',
    phone: '+919816200006',
    name: 'Shweta Kumari',
    rollNumber: 'SKG-MED-01',
    className: 'B.Sc. Medical 3rd Year',
    subject: 'B.Sc. Medical',
    streamId: SEED_IDS.streamSkgBscMed,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'at_risk',
  },
  {
    email: 'skg.bba1@unisole.in',
    phone: '+919816200007',
    name: 'Mohit Chauhan',
    rollNumber: 'SKG-BBA-01',
    className: 'BBA 3rd Year',
    subject: 'BBA',
    streamId: SEED_IDS.streamSkgBba,
    collegeId: SEED_IDS.collegeSarkaghat,
    batchId: SEED_IDS.batchSarkaghat,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'complete',
  },
  // Shimla Batch (Example Batch: 120h = 30 theory + 60 practical + 30 field_work)
  {
    email: 'student1@unisole.in',
    phone: '+919816100001',
    name: 'Aarav Sharma',
    rollNumber: 'GCS2401',
    className: 'B.Sc. 3rd Year',
    subject: 'Computer Science',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'complete',
  },
  {
    email: 'student2@unisole.in',
    phone: '+919816100002',
    name: 'Priya Chauhan',
    rollNumber: 'GCS2402',
    className: 'B.C.A. 3rd Year',
    subject: 'Computer Applications',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'complete',
  },
  {
    email: 'student3@unisole.in',
    phone: '+919816100003',
    name: 'Rohan Negi',
    rollNumber: 'GCS2403',
    className: 'B.Com. 3rd Year',
    subject: 'Data Analytics',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'student4@unisole.in',
    phone: '+919816100004',
    name: 'Simran Thakur',
    rollNumber: 'GCS2404',
    className: 'B.A. 3rd Year',
    subject: 'Economics & AI',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'student5@unisole.in',
    phone: '+919816100005',
    name: 'Karan Verma',
    rollNumber: 'GCS2405',
    className: 'B.Sc. 3rd Year',
    subject: 'Mathematics',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'at_risk',
  },
  {
    email: 'student6@unisole.in',
    phone: '+919816100006',
    name: 'Neha Sharma',
    rollNumber: 'GCS2406',
    className: 'B.C.A. 3rd Year',
    subject: 'Computer Applications',
    collegeId: SEED_IDS.collegeShimla,
    batchId: SEED_IDS.batchShimlaExample,
    mentorEmail: 'mentor.1@unisole.in',
    progressProfile: 'behind',
  },
  // Dharamshala Batch
  {
    email: 'student7@unisole.in',
    phone: '+919816100007',
    name: 'Aditya Katoch',
    rollNumber: 'GCD2401',
    className: 'B.Sc. 3rd Year',
    subject: 'Information Technology',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'complete',
  },
  {
    email: 'student8@unisole.in',
    phone: '+919816100008',
    name: 'Diksha Pathania',
    rollNumber: 'GCD2402',
    className: 'B.C.A. 3rd Year',
    subject: 'Computer Applications',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'student9@unisole.in',
    phone: '+919816100009',
    name: 'Sahil Dogra',
    rollNumber: 'GCD2403',
    className: 'B.Com. 3rd Year',
    subject: 'Commerce',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'on_track',
  },
  {
    email: 'student10@unisole.in',
    phone: '+919816100010',
    name: 'Meenakshi Devi',
    rollNumber: 'GCD2404',
    className: 'B.A. 3rd Year',
    subject: 'Public Administration',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'at_risk',
  },
  {
    email: 'student11@unisole.in',
    phone: '+919816100011',
    name: 'Harsh Mahajan',
    rollNumber: 'GCD2405',
    className: 'B.Sc. 3rd Year',
    subject: 'Physics',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'at_risk',
  },
  {
    email: 'student12@unisole.in',
    phone: '+919816100012',
    name: 'Anjali Rana',
    rollNumber: 'GCD2406',
    className: 'B.C.A. 3rd Year',
    subject: 'Computer Applications',
    collegeId: SEED_IDS.collegeDharamshala,
    batchId: SEED_IDS.batchDharamshala,
    mentorEmail: 'mentor.2@unisole.in',
    progressProfile: 'behind',
  },
];

export interface GeneratedEntrySeed {
  date: string;
  activity_type: ActivityType;
  hours: number;
  title: string;
  description: string;
  learning_outcome: string;
  status: EntryStatus;
}

export function buildEntriesForProgressProfile(
  profile: StudentProgressProfile
): GeneratedEntrySeed[] {
  const templates: Record<
    StudentProgressProfile,
    Array<{ type: ActivityType; hours: number; status: EntryStatus; count: number }>
  > = {
    complete: [
      { type: 'theory', hours: 6, status: 'coordinator_verified', count: 5 },
      { type: 'practical', hours: 6, status: 'coordinator_verified', count: 10 },
      { type: 'field_work', hours: 6, status: 'coordinator_verified', count: 5 },
    ],
    on_track: [
      { type: 'theory', hours: 5, status: 'coordinator_verified', count: 4 },
      { type: 'practical', hours: 6, status: 'coordinator_verified', count: 6 },
      { type: 'field_work', hours: 5, status: 'mentor_verified', count: 3 },
      { type: 'practical', hours: 4, status: 'submitted', count: 2 },
    ],
    at_risk: [
      { type: 'theory', hours: 4, status: 'coordinator_verified', count: 3 },
      { type: 'practical', hours: 5, status: 'mentor_verified', count: 4 },
      { type: 'field_work', hours: 4, status: 'submitted', count: 2 },
    ],
    behind: [
      { type: 'theory', hours: 3, status: 'coordinator_verified', count: 2 },
      { type: 'practical', hours: 4, status: 'submitted', count: 2 },
    ],
  };

  const titlesByType: Record<ActivityType, string[]> = {
    theory: [
      'Orientation & NEP 2020 Internship Guidelines',
      'Fundamentals of AI & Data Literacy',
      'Python Programming & Data Structures',
      'Prompt Engineering & Responsible AI',
      'Project Planning & Documentation Standards',
    ],
    practical: [
      'Data Cleaning & Exploratory Analysis Lab',
      'Building Automated Spreadsheet Dashboards',
      'AI Workflow & Document Summarization Lab',
      'Mini-Project Prototype Development',
      'Testing, Debugging & Version Control',
      'Model Evaluation & Accuracy Tuning',
      'Report Charts & Visualisation Lab',
      'API Integration & Web Form Exercise',
      'Final Project Presentation Dry Run',
      'Code Review & Documentation Polish',
    ],
    field_work: [
      'District Office Digital Literacy Survey',
      'Local School AI & Career Awareness Session',
      'Community Data Collection & Interviews',
      'Municipal e-Governance Field Observation',
      'Field Impact Assessment & Stakeholder Feedback',
    ],
  };

  const outcomesByType: Record<ActivityType, string> = {
    theory: 'Understood core concepts and documented structured study notes.',
    practical: 'Implemented hands-on exercises and verified outputs with mentor.',
    field_work: 'Collected field observations and documented community findings.',
  };

  const entries: GeneratedEntrySeed[] = [];
  let dayOffset = 0;
  const typeCounters: Record<ActivityType, number> = { theory: 0, practical: 0, field_work: 0 };

  for (const block of templates[profile]) {
    for (let i = 0; i < block.count; i++) {
      dayOffset += 1;
      const idx = typeCounters[block.type];
      typeCounters[block.type] += 1;
      const titleList = titlesByType[block.type];
      const title = titleList[idx % titleList.length];
      const date = new Date(Date.UTC(2026, 9, 1 + dayOffset)); // Oct 2026 onwards
      const isoDate = date.toISOString().slice(0, 10);
      entries.push({
        date: isoDate,
        activity_type: block.type,
        hours: block.hours,
        title,
        description: `Completed ${title} as part of the NEP 2020 internship curriculum.`,
        learning_outcome: outcomesByType[block.type],
        status: block.status,
      });
    }
  }

  return entries;
}

