# CoachingOS

CoachingOS is an India-first institute operations platform for coaching centres, tuition providers and professional training institutes.

## Current status

This repository contains the initial responsive dashboard foundation. Dashboard figures and activity are illustrative sample data only. Authentication, tenant isolation, database migrations, fee workflows and Super Admin controls are not yet implemented.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS v4
- Supabase (planned: Auth, PostgreSQL, private Storage)
- Vercel deployment

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

The dashboard preview can run without Supabase credentials. Do not add secrets to Git.

## Product rules

- Institute SaaS subscription payments are manually submitted and verified by one of exactly two provisioned Super Admin accounts.
- Student fee collections are recorded manually by authorised institute staff.
- No payment gateway or automatic recurring payment collection in the MVP.
- Institute data must be isolated by tenant at the database and server-authorization layers.

## Next implementation milestones

1. Supabase project configuration, schema migrations and secure authentication.
2. Tenant membership, role-based permissions and row-level security tests.
3. Student, admission, course, batch and staff workflows.
4. Manual fee invoices, partial payments, allocations and receipts.
5. Attendance, timetable, examinations and results.
6. Two-account Super Admin portal and manual SaaS subscription verification.
