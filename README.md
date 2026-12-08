# UNISOLE Internship Tracker (Logbook + Hours + Report)

A production-quality web application for managing **NEP 2020 undergraduate internships** across Himachal Pradesh colleges for **UNISOLE Skill AI Labs**.

## Architecture Overview

- **Frontend:** Next.js 16 (App Router, TypeScript strict mode), Tailwind CSS v4, TanStack Query, React Hook Form + Zod.
- **Backend & Database:** Supabase (Postgres, Auth Email + Phone OTP, Storage, Row Level Security) with an automatic **zero-key Demo Mode** when Supabase keys are not configured.
- **Document Generation:**
  - **Logbook PDF & `.tex`:** LaTeX (`tectonic`) with UNISOLE branding, college header, weekly records, monthly review, field-work table, and signature blocks + in-app PDF preview modal.
  - **Internship Report:** 12-chapter editor with locked auto-generated hours/weekly tables, exported to **LaTeX PDF** and **DOCX** (`docx` package).
  - **College Reports & Batch Exports:** Per-student College Report PDF + Batch Excel (`.xlsx` via `xlsx`).
  - **Certificates & QR Verification:** Tamper-evident verification codes + QR codes (`qrcode`) linking to `/verify/[code]`.

## Structure, registration and documents

### Tenant Hierarchy
```
UNISOLE (Platform Admin)
 └── College (Hard Tenant Boundary via RLS + API)
      ├── College Coordinator(s)
      ├── Batch (Configurable hour targets & rules)
      │    └── Student (Belongs to 1 college + 1 batch)
      │         ├── Assigned UNISOLE Mentor
      │         └── 10-Item Document Locker (Checklist)
```

- **College Onboarding:** Admins create colleges with university, district, coordinator contacts, custom hour rules, and a unique join code (`UNI-XXXX`).
- **Student Registration (`/join`):** Students register using their college join code, roll number (unique per college), class/subject, phone, email, and a **voluntary participation declaration** (no Aadhaar or DOB collected). Students cannot log hours until approved by their college coordinator.
- **10-Item Document Checklist:** Automatically created upon registration approval:
  1. Registration form and voluntary participation declaration
  2. Logbook
  3. Field-work record (with proof)
  4. Internship report
  5. College report
  6. Hours summary (theory, practical, field work)
  7. Assignment and project submissions
  8. Attendance and session record
  9. Final presentation and viva record
  10. Completion certificate and hours certificate

### CSV Bulk Import Columns
Coordinators can bulk-import students using CSV with these columns:
`full_name,roll_number,class_year,subject_stream,phone,email`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   *(Leave placeholder values to run in **Demo Mode** with one-click login for all roles, or add your Supabase URL + keys for live Postgres/Auth.)*
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Seed Supabase (when connected to a live Supabase project):
   ```bash
   npm run db:seed
   ```

## Running Tests & Checks

```bash
npm run typecheck
npm run lint
npm test
```

## Assumptions

- When `NEXT_PUBLIC_SUPABASE_ANON_KEY` is unset or equals `your-anon-key`, the app runs in **Demo Mode** backed by an in-memory store seeded with 2 colleges (Shimla 120h and Dharamshala 150h) and 12 students.
- Server-side LaTeX PDF compilation uses `tectonic` (installed locally at `/opt/homebrew/bin/tectonic`); `.tex` and `.docx` exports work without `tectonic`.
- Certificate issuance requires all completion conditions to pass (`total_coordinator_verified >= target`, category minimums met, all 12 report chapters mentor-approved, mentor sign-off, and coordinator sign-off).
