# Phase 3 — Unified Portal Foundation

_Status: implementation contract and review package on a feature branch. This is not a production activation._

## Goal

Create one coherent student-facing experience for Nationalist Academy – AIOU Coaching while preserving the existing CMS/CoMS and LMS systems. The portal should hide unnecessary product boundaries from learners, but must not pretend the two databases or authentication systems have already been merged.

## What this phase establishes

1. A canonical role vocabulary for learners, guardians, tutors, content managers, support agents, institution reviewers, administrators and platform owners.
2. A role/capability registry in `data/portal-access-model.json` that can be validated automatically.
3. A documented trust boundary: roles originate from trusted server-managed assignments or trusted `app_metadata`; never from editable profile fields, URL parameters or client-side state.
4. A product/data boundary: the Supabase project now displayed as **Portal** (ref `rumigitmputjpemgwpza`) is the existing CMS/CoMS database with a changed display name. The separate LMS project remains `tjfqkawhojobdartjoki`. Renaming did not merge data or change project references.
5. Catalogue verification rules for institutions, programmes, sessions and subjects. Unverified records remain clearly marked and must not be presented as official.

## Architecture decision

**One learner experience does not require one database today.**

- Portal/CMS continues to own its existing administration, admissions, attendance, assignments, marks, finance and notices data.
- LMS continues to own its course, lesson, quiz, attempt and learning-progress data.
- The student-facing shell may present a unified navigation and link to authorized modules, but it must not make direct cross-project assumptions or reuse credentials/keys.
- A future shared identity layer requires a separate design covering account matching, verified email, duplicate accounts, role provenance, session lifecycle, recovery, consent, audit, RLS, rollback and migration. Until then, each backend remains authoritative for its own data.
- No cross-project database foreign keys, replicated student PII, broad service-role proxy or shared browser service-role key is permitted.

## Role and permission model

The machine-readable registry is a proposal, not an access grant.

| Canonical role | Intended scope | Assignment rule |
|---|---|---|
| learner | Own profile, enrolled learning, own drafts, practice and support | Default registration role only |
| guardian | Explicitly linked learner summary and support | Verified relationship; never self-link |
| tutor | Assigned learners and assigned teaching/support work | Trusted staff assignment |
| content_manager | Draft learning content and resource metadata | Trusted staff assignment |
| support_agent | Assigned support requests | Trusted staff assignment |
| institution_reviewer | Source verification and catalogue review | Trusted reviewer assignment |
| admin | Portal operations and role administration | Restricted trusted assignment |
| super_admin | Platform/security policy | Owner-controlled, audited assignment |

Capabilities must be checked server-side and by database RLS. The frontend may hide unavailable actions for clarity, but this is not authorization. Role changes and privileged actions must be audited. Staff must receive only the minimum scope needed for their work.

### Legacy-role mapping

Existing CMS labels (student, parent, teacher, principal, vice_principal, accountant, staff, admin) are not silently converted. The registry records candidate mappings for review only. In particular, principal/vice-principal do not automatically gain platform-owner privileges, and accountant/generic staff require a task-specific permission map.

## Data and privacy rules

- Keep profile fields minimal; do not collect CNIC, passwords, OTPs, payment credentials or unrelated sensitive details for ordinary learning.
- A learner can edit only explicitly approved learning-preference fields on their own row. They cannot edit roles, student IDs, enrolments, marks, fees or verification status.
- Guardian access requires an explicit verified relationship and a narrow field allowlist.
- Never expose another learner's profile, drafts, uploads, attempts, marks or support requests.
- Marketing consent is separate, optional, unchecked by default, revocable and auditable. Account verification is not marketing consent.
- For minors, use age-appropriate privacy defaults and guardian-consent checks where legally required.
- Do not send learner content to an AI provider without clear disclosure and an appropriate user action; keep a manual/non-AI route.

## Catalogue verification contract

Every institution, programme, session, subject and syllabus record starts as `unverified`. A record can be labelled `verified` only when it has a source URL, issuing authority, reviewer identity and checked date. Keep effective dates/version history. Retire outdated records rather than silently overwriting historical syllabus information.

## Current Portal Supabase audit evidence

A read-only inspection of project `rumigitmputjpemgwpza` reported:

- PostgreSQL 17; project status `ACTIVE_HEALTHY`.
- 45 public base tables; RLS enabled on all 45.
- 115 public policies.
- 25 migration records returned by the project migration listing.
- No critical security findings returned by the security issue query.
- Warnings require review: two public SECURITY DEFINER functions were reported executable by anonymous users; eight were reported executable by authenticated users; leaked-password protection was reported disabled.

These are point-in-time observations, not proof of end-to-end security. Function bodies, grants, Auth configuration and policy semantics still require review before changing anything. Do not disable functions or change Auth settings as part of this phase.

## Explicitly not done

- No database migration was applied or created for execution.
- No table, policy, function, grant, Auth setting, key or student record was changed.
- No LMS config was pointed at the Portal project.
- No accounts were merged and no role claims were rewritten.
- No deployment, domain change, PR merge or production publish occurred.
- No paid service or dependency was added.

## Validation

Run:

```bash
npm run test:portal-contract
```

The contract test checks that canonical roles and capabilities are internally consistent, learner registration defaults to the least-privileged role, privileged capabilities are not assigned to learners, and the two Supabase project references remain separate.

## Manual acceptance gates before runtime integration

1. Review the Portal Auth configuration and exact role-assignment mechanism.
2. Inspect SECURITY DEFINER function bodies and execute grants; resolve anonymous execution warnings only after confirming intended callers.
3. Enable leaked-password protection only after reviewing the Auth provider configuration and expected user impact.
4. Verify the separate LMS project URL, publishable key, Auth, schema and RLS independently; never reuse Portal keys.
5. Design a non-destructive identity-linking flow and synthetic-account isolation tests.
6. Implement the shared navigation shell behind a feature flag, then run keyboard, mobile, RTL/LTR and cross-account tests.
7. Obtain separate approval before any staging migration, Auth setting change, deployment or merge.

## Rollback

This phase adds only documentation, a JSON contract and a Node test. Revert the feature branch/PR to remove the proposal; no provider-side rollback is needed because no live service was changed.
