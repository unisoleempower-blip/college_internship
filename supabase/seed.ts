import { createAdminClient } from '../src/lib/supabase/admin';
import {
  SEED_COLLEGES,
  SEED_IDS,
  SEED_STAFF,
  SEED_STUDENTS,
  buildEntriesForProgressProfile,
} from './seed-data';

async function ensureAuthUser(
  supabase: ReturnType<typeof createAdminClient>,
  params: {
    email: string;
    phone: string;
    password: string;
    role: string;
    name: string;
    collegeId: string | null;
  }
): Promise<string> {
  const { data: listData } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = listData?.users?.find((u) => u.email === params.email);

  let userId: string;
  if (existing) {
    userId = existing.id;
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: params.email,
      phone: params.phone,
      password: params.password,
      email_confirm: true,
      phone_confirm: true,
      user_metadata: {
        role: params.role,
        name: params.name,
      },
    });
    if (error || !data.user) {
      throw new Error(`Failed creating auth user ${params.email}: ${error?.message}`);
    }
    userId = data.user.id;
  }

  const { error: profileErr } = await supabase.from('profiles').upsert({
    id: userId,
    role: params.role,
    name: params.name,
    email: params.email,
    phone: params.phone,
    college_id: params.collegeId,
    onboarding_completed: true,
  });

  if (profileErr) {
    throw new Error(`Failed upserting profile for ${params.email}: ${profileErr.message}`);
  }

  return userId;
}

async function main() {
  const supabase = createAdminClient();
  console.log('Seeding UNISOLE Internship Tracker...');

  // 1. Colleges
  for (const college of SEED_COLLEGES) {
    const { error } = await supabase.from('colleges').upsert(college, { onConflict: 'id' });
    if (error) throw new Error(`College upsert error: ${error.message}`);
  }

  // 2. Programme
  const { error: progErr } = await supabase.from('programmes').upsert(
    {
      id: SEED_IDS.programmeAi,
      name: 'NEP 2020 Skill & AI Internship',
      domain: 'Applied AI & Digital Skills',
      description:
        'Undergraduate internship programme aligned with NEP 2020 credit and logbook standards.',
    },
    { onConflict: 'id' }
  );
  if (progErr) throw new Error(`Programme upsert error: ${progErr.message}`);

  // 3. Batches + Configurable Hour Targets
  const batches: Array<{
    id: string;
    college_id: string;
    programme_id: string;
    name: string;
    start_date: string;
    end_date: string;
    status: string;
  }> = [
    {
      id: SEED_IDS.batchShimlaExample,
      college_id: SEED_IDS.collegeShimla,
      programme_id: SEED_IDS.programmeAi,
      name: 'Shimla Batch 2026-A (Example 120h Batch)',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      status: 'active',
    },
    {
      id: SEED_IDS.batchDharamshala,
      college_id: SEED_IDS.collegeDharamshala,
      programme_id: SEED_IDS.programmeAi,
      name: 'Dharamshala Batch 2026-A',
      start_date: '2026-10-01',
      end_date: '2026-12-31',
      status: 'active',
    },
  ];

  for (const batch of batches) {
    const { error } = await supabase.from('batches').upsert(batch, { onConflict: 'id' });
    if (error) throw new Error(`Batch upsert error: ${error.message}`);

    const { error: targetErr } = await supabase.from('hour_targets').upsert(
      {
        batch_id: batch.id,
        total_hours: 120,
        min_theory_hours: 30,
        min_practical_hours: 60,
        min_field_hours: 30,
        daily_cap_hours: 10,
        weekly_cap_hours: 40,
        credits: 4,
        is_example: batch.id === SEED_IDS.batchShimlaExample,
      },
      { onConflict: 'batch_id' }
    );
    if (targetErr) throw new Error(`Hour target upsert error: ${targetErr.message}`);
  }

  // 4. Staff (1 admin, 2 mentors, 2 coordinators)
  const staffIdsByEmail = new Map<string, string>();
  for (const staff of SEED_STAFF) {
    const id = await ensureAuthUser(supabase, staff);
    staffIdsByEmail.set(staff.email, id);
  }

  // 5. 12 Students + Entries
  for (const studentSpec of SEED_STUDENTS) {
    const profileId = await ensureAuthUser(supabase, {
      email: studentSpec.email,
      phone: studentSpec.phone,
      password: 'Password@123',
      role: 'student',
      name: studentSpec.name,
      collegeId: studentSpec.collegeId,
    });

    const mentorId = staffIdsByEmail.get(studentSpec.mentorEmail) ?? null;
    const isComplete = studentSpec.progressProfile === 'complete';

    const { data: studentRow, error: studentErr } = await supabase
      .from('students')
      .upsert(
        {
          profile_id: profileId,
          batch_id: studentSpec.batchId,
          roll_number: studentSpec.rollNumber,
          class_name: studentSpec.className,
          subject: studentSpec.subject,
          mentor_id: mentorId,
          mentor_signoff_at: isComplete ? new Date().toISOString() : null,
          coordinator_signoff_at: isComplete ? new Date().toISOString() : null,
        },
        { onConflict: 'profile_id' }
      )
      .select()
      .single();

    if (studentErr || !studentRow) {
      throw new Error(`Student upsert error for ${studentSpec.email}: ${studentErr?.message}`);
    }

    // Only seed entries if student has none yet (idempotent re-runs)
    const { count } = await supabase
      .from('time_entries')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', studentRow.id);

    if (!count || count === 0) {
      const entries = buildEntriesForProgressProfile(studentSpec.progressProfile).map((e) => ({
        ...e,
        student_id: studentRow.id,
        verified_by_mentor_id:
          e.status === 'mentor_verified' || e.status === 'coordinator_verified' ? mentorId : null,
        mentor_verified_at:
          e.status === 'mentor_verified' || e.status === 'coordinator_verified'
            ? new Date().toISOString()
            : null,
        coordinator_verified_at:
          e.status === 'coordinator_verified' ? new Date().toISOString() : null,
      }));

      const { error: entriesErr } = await supabase.from('time_entries').insert(entries);
      if (entriesErr) throw new Error(`Entries insert error: ${entriesErr.message}`);
    }
  }

  console.log('Seed completed successfully! 1 admin, 2 colleges, 2 mentors, 2 coordinators, 12 students.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
