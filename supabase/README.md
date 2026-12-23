# Supabase database foundation

## Migration

The initial tenancy and authorization migration is:

`migrations/20261223120000_tenancy_and_authorization_foundation.sql`

It creates profiles, institutes, branches, institute memberships, global and institute-scoped roles, permissions, role assignments, audit logs, and the two reserved platform-admin slots.

## Important security decisions

- Every table in the exposed `public` schema has RLS enabled.
- `anon` receives no table privileges. Authenticated users receive only the reads and profile updates needed by this foundation.
- Institute creation, membership changes, role assignment, audit-log writes, and platform-admin provisioning have no authenticated-client write policies. Add these workflows through validated server-side routes.
- Authorization helpers live in the non-exposed `private` schema. Their SECURITY DEFINER functions use an empty search path, schema-qualified references, and restricted EXECUTE grants.
- Institute-scoped foreign keys prevent a branch or member from being attached to a different institute. Triggers ensure global system roles can be assigned across institutes while institute-custom roles and their permissions remain scoped to their own institute.
- Platform-admin checks require both a provisioned admin slot and an MFA-authenticated JWT with assurance level `aal2`.

## Provisioning exactly two platform administrators

The database reserves only slots `1` and `2`; it does not guess which Auth users should receive them. After creating the two intended Auth users and enabling/enforcing MFA for both accounts, a trusted project owner must insert the two verified user UUIDs through the Supabase SQL editor:

```sql
insert into public.platform_admins(slot, user_id)
values
  (1, '<FIRST_AUTH_USER_UUID>'),
  (2, '<SECOND_AUTH_USER_UUID>');
```

Do not expose INSERT, UPDATE, or DELETE on `platform_admins` to application users. Do not create a third slot. Keep the two account identities and recovery process documented outside the application.

## Apply and verify

1. Create a Supabase project and link the repository using the current Supabase CLI workflow.
2. Review the migration in a disposable development project first.
3. Apply the migration to development, then run database advisors and RLS tests.
4. Verify cross-tenant denial using two separate institute memberships, including attempts to read another institute's branches, memberships, roles, and audit logs.
5. Verify an ordinary authenticated session (AAL1) cannot pass `private.is_platform_admin()`; verify each provisioned admin passes only with an AAL2 session.
6. Only after the tests pass should the migration be applied to production.

Supabase CLI v3 changed database commands to target the local stack by default and requires explicit remote targeting/confirmation for hosted changes. Check the installed CLI's `--help` before running commands. New public tables may also require explicit grants to be exposed through the Data API; the migration grants only the intended authenticated reads.

## Not implemented yet

This migration is a database foundation, not a complete SaaS backend. It does not yet implement institute onboarding, invitations, staff management screens, subscription records, student/fee workflows, or the Super Admin UI. No production Supabase project has been connected or migration execution verified yet.
