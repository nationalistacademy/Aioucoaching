-- CampusDesk / College Management System
-- Standalone schema foundation. Apply ONLY to a separately created Supabase project.
-- No hosted database has been changed by committing this file.

create extension if not exists pgcrypto;

create type public.app_role as enum ('super_admin','college_admin','principal','teacher','hr','accountant','parent');
create type public.person_type as enum ('student','staff');
create type public.record_status as enum ('active','inactive','archived');
create type public.attendance_method as enum ('qr','manual');
create type public.attendance_status as enum ('present','absent','late','excused');
create type public.attendance_event_type as enum ('check_in','check_out','correction');
create type public.review_status as enum ('pending','accepted','flagged','rejected');
create type public.payment_method as enum ('cash','bank_transfer','cheque','other');
create type public.payment_status as enum ('confirmed','reversed','pending');
create type public.submission_type as enum ('result','exam_paper','academic_change','assignment');
create type public.submission_status as enum ('draft','submitted','principal_approved','published','returned_for_correction','rejected','withdrawn');
create type public.approval_stage as enum ('teacher','principal','college_admin');
create type public.approval_decision as enum ('submitted','approved','returned','rejected','published');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null,
  phone text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  check (ends_on >= starts_on)
);
create unique index academic_sessions_one_current on public.academic_sessions(is_current) where is_current;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  level_order integer,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now()
);
create table public.sections (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  name text not null,
  code text not null,
  status public.record_status not null default 'active',
  unique(class_id, code)
);
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  status public.record_status not null default 'active'
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  person_type public.person_type not null,
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  admission_or_employee_no text unique,
  email text,
  phone text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index people_name_idx on public.people using gin (to_tsvector('simple', full_name));

create table public.students (
  id uuid primary key references public.people(id) on delete restrict,
  admission_date date,
  guardian_name text,
  emergency_contact text
);
create table public.staff (
  id uuid primary key references public.people(id) on delete restrict,
  department text,
  designation text,
  joined_on date
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  class_id uuid not null references public.classes(id) on delete restrict,
  section_id uuid references public.sections(id) on delete restrict,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  enrolled_on date not null default current_date,
  status public.record_status not null default 'active',
  unique(student_id, session_id)
);
create table public.class_subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  unique(class_id, subject_id, session_id)
);
create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.staff(id) on delete restrict,
  class_subject_id uuid not null references public.class_subjects(id) on delete restrict,
  section_id uuid references public.sections(id) on delete restrict,
  unique(teacher_id, class_subject_id, section_id)
);

create table public.parent_student_links (
  id uuid primary key default gen_random_uuid(),
  parent_profile_id uuid not null references public.profiles(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected','revoked')),
  verified_by uuid references public.profiles(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique(parent_profile_id, student_id),
  check ((verification_status = 'verified') = (verified_at is not null))
);

create table public.id_cards (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete restrict,
  qr_token_hash text not null unique,
  issued_at timestamptz not null default now(),
  expires_at timestamptz,
  status public.record_status not null default 'active',
  created_by uuid references public.profiles(id) on delete restrict
);
create table public.attendance_devices (
  id uuid primary key default gen_random_uuid(),
  device_name text not null,
  device_type text not null default 'qr_scanner',
  location text,
  secret_hash text,
  status public.record_status not null default 'active',
  registered_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.attendance_events (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete restrict,
  event_at timestamptz not null default now(),
  event_type public.attendance_event_type not null,
  method public.attendance_method not null,
  device_id uuid references public.attendance_devices(id) on delete restrict,
  recorded_by uuid references public.profiles(id) on delete restrict,
  review_status public.review_status not null default 'pending',
  idempotency_key text unique,
  source_note text,
  created_at timestamptz not null default now(),
  check ((method = 'qr' and device_id is not null) or method = 'manual')
);
create index attendance_events_person_time_idx on public.attendance_events(person_id, event_at desc);

-- Daily gate attendance from QR. Unique per person/day; per-class teacher sheets live separately.
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete restrict,
  attendance_date date not null,
  check_in_at timestamptz,
  check_out_at timestamptz,
  method public.attendance_method not null,
  status public.attendance_status not null,
  source_event_id uuid unique references public.attendance_events(id) on delete restrict,
  marked_by uuid references public.profiles(id) on delete restrict,
  remarks text,
  created_at timestamptz not null default now(),
  unique(person_id, attendance_date),
  check (check_out_at is null or check_in_at is not null)
);
create table public.class_attendance_sheets (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references public.class_subjects(id) on delete restrict,
  section_id uuid references public.sections(id) on delete restrict,
  attendance_date date not null,
  submitted_by uuid not null references public.profiles(id) on delete restrict,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted' check (status in ('draft','submitted','locked','returned')),
  unique(class_subject_id, section_id, attendance_date)
);
create table public.class_attendance_entries (
  id uuid primary key default gen_random_uuid(),
  sheet_id uuid not null references public.class_attendance_sheets(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  status public.attendance_status not null,
  remarks text,
  marked_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique(sheet_id, student_id)
);
create table public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid references public.attendance(id) on delete restrict,
  class_entry_id uuid references public.class_attendance_entries(id) on delete restrict,
  old_status public.attendance_status,
  new_status public.attendance_status not null,
  reason text not null check (length(trim(reason)) >= 8),
  requested_by uuid not null references public.profiles(id) on delete restrict,
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(attendance_id, class_entry_id) = 1)
);

create table public.fee_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  status public.record_status not null default 'active'
);
create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  fee_category_id uuid not null references public.fee_categories(id) on delete restrict,
  amount numeric(12,2) not null check (amount >= 0),
  frequency text not null check (frequency in ('one_time','monthly','term','annual')),
  created_by uuid references public.profiles(id) on delete restrict,
  unique(class_id, session_id, fee_category_id, frequency)
);
create table public.student_invoices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  invoice_no text not null unique,
  issue_date date not null default current_date,
  due_date date,
  total_amount numeric(12,2) not null check (total_amount >= 0),
  status text not null default 'unpaid' check (status in ('unpaid','partially_paid','paid','overdue','cancelled')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (due_date is null or due_date >= issue_date)
);
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.student_invoices(id) on delete restrict,
  fee_category_id uuid references public.fee_categories(id) on delete restrict,
  description text not null,
  amount numeric(12,2) not null check (amount >= 0)
);
-- A payment may be split across invoices; allocations are the only invoice link.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  payment_method public.payment_method not null,
  reference_no text,
  paid_at timestamptz not null default now(),
  received_by uuid not null references public.profiles(id) on delete restrict,
  status public.payment_status not null default 'confirmed',
  notes text,
  created_at timestamptz not null default now()
);
create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  invoice_id uuid not null references public.student_invoices(id) on delete restrict,
  allocated_amount numeric(12,2) not null check (allocated_amount > 0),
  unique(payment_id, invoice_id)
);
create table public.payment_reversals (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payments(id) on delete restrict,
  reason text not null check (length(trim(reason)) >= 8),
  reversed_by uuid not null references public.profiles(id) on delete restrict,
  authorized_by uuid not null references public.profiles(id) on delete restrict,
  reversed_at timestamptz not null default now()
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  expense_date date not null default current_date,
  recorded_by uuid not null references public.profiles(id) on delete restrict,
  approved_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references public.class_subjects(id) on delete restrict,
  title text not null,
  instructions text,
  due_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references public.class_subjects(id) on delete restrict,
  title text not null,
  exam_date date,
  total_marks numeric(8,2) not null check (total_marks > 0),
  created_by uuid not null references public.profiles(id) on delete restrict
);
create table public.marks (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  marks_obtained numeric(8,2) not null check (marks_obtained >= 0),
  entered_by uuid not null references public.profiles(id) on delete restrict,
  content_version integer not null default 1,
  unique(exam_id, student_id)
);

create table public.academic_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_type public.submission_type not null,
  title text not null,
  entity_type text,
  entity_id uuid,
  submitted_by uuid not null references public.profiles(id) on delete restrict,
  submitted_at timestamptz,
  status public.submission_status not null default 'draft',
  current_stage public.approval_stage not null default 'teacher',
  content_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.academic_approval_steps (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.academic_submissions(id) on delete restrict,
  stage public.approval_stage not null,
  assigned_role public.app_role not null,
  assigned_user_id uuid references public.profiles(id) on delete restrict,
  decision public.approval_decision not null,
  decision_by uuid references public.profiles(id) on delete restrict,
  decision_at timestamptz,
  approved_content_version integer,
  comments text,
  created_at timestamptz not null default now(),
  unique(submission_id, stage, created_at)
);
create table public.academic_change_logs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.academic_submissions(id) on delete restrict,
  field_name text not null,
  old_value text,
  new_value text,
  changed_by uuid not null references public.profiles(id) on delete restrict,
  changed_at timestamptz not null default now(),
  content_version integer not null
);

create table public.parent_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete restrict
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id text,
  reason text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

-- Trusted role claim: provision app_metadata.role through a trusted admin process.
create or replace function public.current_app_role()
returns public.app_role
language sql stable
set search_path = ''
as $$
  select nullif((select auth.jwt()) -> 'app_metadata' ->> 'role', '')::public.app_role
$$;

create or replace function public.has_any_role(allowed public.app_role[])
returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce(public.current_app_role() = any(allowed), false)
$$;

-- All public-schema application tables are RLS protected. Grants are deliberately limited.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
    and tablename not in ('schema_migrations') loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('revoke all on table public.%I from anon', t.tablename);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t.tablename);
  end loop;
end $$;

-- Profile: user can read/update own non-role profile only; role is never stored here.
create policy profiles_select_self_or_admin on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy profiles_update_self on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Reference/roster data: staff/admin roles only; parent access is through linked student records.
create policy sessions_read_staff on public.academic_sessions for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr','accountant']::public.app_role[]));
create policy classes_read_staff on public.classes for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr','accountant']::public.app_role[]));
create policy sections_read_staff on public.sections for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr','accountant']::public.app_role[]));
create policy subjects_read_staff on public.subjects for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));

create policy people_read_authorized on public.people for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr','accountant']::public.app_role[])
  or exists(select 1 from public.parent_student_links l join public.students s on s.id=l.student_id
    where s.id=people.id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy people_manage_admin_hr on public.people for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]));
create policy students_read_authorized on public.students for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr','accountant']::public.app_role[])
 or exists(select 1 from public.parent_student_links l where l.student_id=students.id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy students_manage_admin_hr on public.students for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]));
create policy staff_read_admin_hr on public.staff for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','hr']::public.app_role[]));
create policy staff_manage_admin_hr on public.staff for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]));

create policy parent_links_parent_or_admin_read on public.parent_student_links for select to authenticated
using (parent_profile_id=(select auth.uid()) or public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy parent_links_admin_manage on public.parent_student_links for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));

-- Teachers see only their assigned classes; admin/principal can inspect all.
create policy enrollments_read_role_scope on public.enrollments for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','hr','accountant']::public.app_role[])
 or exists(select 1 from public.teacher_assignments ta join public.class_subjects cs on cs.id=ta.class_subject_id
   join public.people tp on tp.id=ta.teacher_id where tp.profile_id=(select auth.uid()) and cs.class_id=enrollments.class_id)
 or exists(select 1 from public.parent_student_links l where l.student_id=enrollments.student_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy enrollments_admin_manage on public.enrollments for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy class_subjects_staff_read on public.class_subjects for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy teacher_assignments_read_self_admin on public.teacher_assignments for select to authenticated
using (exists(select 1 from public.people tp where tp.id=teacher_assignments.teacher_id and tp.profile_id=(select auth.uid())) or public.has_any_role(array['super_admin','college_admin','principal']::public.app_role[]));
create policy teacher_assignments_admin_manage on public.teacher_assignments for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));

-- Attendance: no parent writes. QR device/event inserts are reserved for a later server-side function.
create policy attendance_read_authorized on public.attendance for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr']::public.app_role[])
 or exists(select 1 from public.parent_student_links l where l.student_id=attendance.person_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy attendance_admin_manage on public.attendance for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','hr']::public.app_role[]));
create policy attendance_sheets_read_staff on public.class_attendance_sheets for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy attendance_sheets_teacher_insert on public.class_attendance_sheets for insert to authenticated
with check (submitted_by=(select auth.uid()) and public.has_any_role(array['teacher','college_admin','super_admin']::public.app_role[]));
create policy attendance_entries_read_staff on public.class_attendance_entries for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy attendance_entries_teacher_insert on public.class_attendance_entries for insert to authenticated
with check (marked_by=(select auth.uid()) and public.has_any_role(array['teacher','college_admin','super_admin']::public.app_role[]));
create policy attendance_corrections_read_staff on public.attendance_corrections for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher','hr']::public.app_role[]));
create policy attendance_corrections_request on public.attendance_corrections for insert to authenticated
with check (requested_by=(select auth.uid()) and public.has_any_role(array['teacher','hr','college_admin','super_admin']::public.app_role[]));
create policy attendance_corrections_review on public.attendance_corrections for update to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','principal']::public.app_role[]));

-- QR tokens and devices are visible/manageable only to admins. Do not expose raw tokens in the DB.
create policy id_cards_admin_only on public.id_cards for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy attendance_devices_admin_only on public.attendance_devices for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy attendance_events_read_staff on public.attendance_events for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','hr']::public.app_role[]));
create policy attendance_events_manual_insert on public.attendance_events for insert to authenticated
with check (method='manual' and recorded_by=(select auth.uid()) and public.has_any_role(array['college_admin','hr','teacher']::public.app_role[]));

-- Fees: accountants operate financial records; parents read their linked child's invoices/receipts only.
create policy fee_categories_read_finance on public.fee_categories for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]));
create policy fee_categories_manage_finance on public.fee_categories for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy fee_structures_read_finance on public.fee_structures for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]));
create policy fee_structures_manage_finance on public.fee_structures for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy invoices_read_finance_parent on public.student_invoices for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[])
 or exists(select 1 from public.parent_student_links l where l.student_id=student_invoices.student_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy invoices_manage_finance on public.student_invoices for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy invoice_items_read_finance_parent on public.invoice_items for select to authenticated
using (exists(select 1 from public.student_invoices i where i.id=invoice_items.invoice_id and
 (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]) or
 exists(select 1 from public.parent_student_links l where l.student_id=i.student_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'))));
create policy invoice_items_manage_finance on public.invoice_items for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy payments_read_finance_parent on public.payments for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[])
 or exists(select 1 from public.payment_allocations pa join public.student_invoices i on i.id=pa.invoice_id join public.parent_student_links l on l.student_id=i.student_id where pa.payment_id=payments.id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy payments_insert_accountant on public.payments for insert to authenticated
with check (received_by=(select auth.uid()) and public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy payment_allocations_read_finance_parent on public.payment_allocations for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]) or exists(select 1 from public.student_invoices i join public.parent_student_links l on l.student_id=i.student_id where i.id=payment_allocations.invoice_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy payment_allocations_insert_accountant on public.payment_allocations for insert to authenticated
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));
create policy payment_reversals_read_finance on public.payment_reversals for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]));
create policy payment_reversals_insert_authorized on public.payment_reversals for insert to authenticated
with check (reversed_by=(select auth.uid()) and authorized_by<>(select auth.uid()) and public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy expenses_finance_read on public.expenses for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','accountant']::public.app_role[]));
create policy expenses_finance_manage on public.expenses for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','accountant']::public.app_role[]));

-- Academic records and three-stage workflow.
create policy assignments_read_teacher_parent on public.assignments for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy assignments_manage_teacher_admin on public.assignments for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','teacher']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','teacher']::public.app_role[]));
create policy exams_read_academic on public.exams for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy exams_manage_teacher_admin on public.exams for all to authenticated
using (public.has_any_role(array['super_admin','college_admin','teacher']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin','teacher']::public.app_role[]));
create policy marks_read_role_scope on public.marks for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]) or exists(select 1 from public.parent_student_links l where l.student_id=marks.student_id and l.parent_profile_id=(select auth.uid()) and l.verification_status='verified'));
create policy marks_insert_teacher on public.marks for insert to authenticated
with check (entered_by=(select auth.uid()) and public.has_any_role(array['teacher','college_admin','super_admin']::public.app_role[]));
create policy submissions_read_academic_parent on public.academic_submissions for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy submissions_teacher_insert on public.academic_submissions for insert to authenticated
with check (submitted_by=(select auth.uid()) and status in ('draft','submitted') and public.has_any_role(array['teacher','college_admin','super_admin']::public.app_role[]));
-- Direct client updates are blocked. Status transitions/version checks must be implemented as audited server-side RPCs before production.
revoke update, delete on public.academic_submissions from authenticated;
create policy approval_steps_read_academic on public.academic_approval_steps for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy approval_steps_insert_authorized on public.academic_approval_steps for insert to authenticated
with check (decision_by=(select auth.uid()) and (
 (stage='principal' and public.has_any_role(array['principal','super_admin']::public.app_role[])) or
 (stage='college_admin' and public.has_any_role(array['college_admin','super_admin']::public.app_role[])) or
 (stage='teacher' and public.has_any_role(array['teacher','super_admin']::public.app_role[]))));
create policy change_logs_read_academic on public.academic_change_logs for select to authenticated
using (public.has_any_role(array['super_admin','college_admin','principal','teacher']::public.app_role[]));
create policy change_logs_insert_teacher_admin on public.academic_change_logs for insert to authenticated
with check (changed_by=(select auth.uid()) and public.has_any_role(array['teacher','college_admin','super_admin']::public.app_role[]));

create policy notices_read_published on public.parent_notices for select to authenticated
using (published_at is not null and (public.has_any_role(array['super_admin','college_admin','principal','teacher','parent']::public.app_role[])));
create policy notices_manage_admin on public.parent_notices for all to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]))
with check (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy audit_logs_admin_read on public.audit_logs for select to authenticated
using (public.has_any_role(array['super_admin','college_admin']::public.app_role[]));
create policy audit_logs_insert_actor on public.audit_logs for insert to authenticated
with check (actor_profile_id=(select auth.uid()));

-- Prevent ordinary clients from deleting financial and audit history.
revoke delete on public.payments, public.payment_allocations, public.payment_reversals, public.audit_logs,
  public.attendance_events, public.academic_approval_steps, public.academic_change_logs from authenticated;

-- Sequence permissions for identity-backed audit log.
grant usage, select on sequence public.audit_logs_id_seq to authenticated;

comment on schema public is 'CampusDesk single-college management schema. Apply only in its dedicated Supabase project.';
comment on table public.attendance is 'Daily gate attendance; class-level attendance is recorded separately in class_attendance_sheets and entries.';
comment on table public.payments is 'Immutable manual payment records; corrections are represented by payment_reversals.';
comment on table public.academic_approval_steps is 'Append-only approval history. approved_content_version must match the current submission version before publication.';
