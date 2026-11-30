-- ============================================================================
-- College Management System (CMS) — Part F step 5: fees and expenses
--
-- Target: the separate Supabase project created for the college ERP
-- ("cms", ref rumigitmputjpemgwpza). NEVER apply this to the AIOU Coaching LMS
-- project, whose migrations live in /supabase/migrations.
--
-- Builds on migrations 1-6 and creates:
--   1. fee_categories, fee_structures
--   2. student_invoices, invoice_items
--   3. payments, payment_allocations, payment_reversals
--   4. expense_categories, expenses
--   5. private.invoice_balance(uuid), private.recalc_invoice_status(uuid)
--   6. private.issue_invoice(uuid), private.void_invoice(uuid, text),
--      private.allocate_payment(uuid, uuid, numeric),
--      private.approve_reversal(uuid) and their public wrappers
--   7. document-number functions so no client needs a sequence privilege
--   8. guard triggers: due date from policy, month-end due day from policy,
--      accountant discount ceiling from policy, future-date refusal, immutable
--      money fields, append-only allocations, payment/invoice caps, reversal
--      caps, invoice status derivation, expense approval rules
--   9. audit triggers on the money tables
--  10. RLS policies and grants for all nine tables
--
-- Design decisions (all from the schema spec, Part C4 and Part F step 5):
--   * A payment never names an invoice. payment_allocations is the only link,
--     so one receipt can settle several invoices and one invoice can be paid by
--     several receipts.
--   * Money rows are reversed, never deleted, and no table has a DELETE policy.
--     An allocation is append-only: a correction is a new negative row created
--     by an approved reversal.
--   * invoice.total_amount is a generated column; status is derived from net
--     allocations by a trigger, never typed by hand.
--   * Three values come from migration 6 policy, not constants:
--       fees.invoice_due_days        due_date = issue_date + days
--       fees.default_due_day         monthly fee_structures.due_day when null
--       fees.discount_limit_percent  ceiling an accountant may apply
--   * Document numbers are produced by security-definer functions, so the
--     invoice/receipt/voucher sequences stay owner-only. Numbers are unique and
--     year-stamped; a rolled-back transaction may leave a gap (no gapless claim).
--   * expenses have their own approval: accountant/admin draft, admin/principal
--     approval, no edits once approved or paid, void instead of delete.
--
-- Safe to re-run: tables use `if not exists`, functions/views/triggers are
-- replaced, indexes `if not exists`, policies dropped and recreated, and no
-- statement drops or deletes data.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Document numbers
-- ---------------------------------------------------------------------------
-- Six-digit, year-stamped, sequence-backed. The functions are security definer
-- so `authenticated` needs no USAGE on any sequence: a client cannot burn
-- numbers by calling nextval directly.

create sequence if not exists public.invoice_no_seq;
create sequence if not exists public.receipt_no_seq;
create sequence if not exists public.voucher_no_seq;

create or replace function private.next_invoice_no()
returns text
language sql
volatile
security definer
set search_path = ''
as $fn$
  select 'INV-' || to_char(now() at time zone 'Asia/Karachi', 'YYYY')
         || '-' || lpad(nextval('public.invoice_no_seq')::text, 6, '0');
$fn$;

create or replace function private.next_receipt_no()
returns text
language sql
volatile
security definer
set search_path = ''
as $fn$
  select 'RCP-' || to_char(now() at time zone 'Asia/Karachi', 'YYYY')
         || '-' || lpad(nextval('public.receipt_no_seq')::text, 6, '0');
$fn$;

create or replace function private.next_voucher_no()
returns text
language sql
volatile
security definer
set search_path = ''
as $fn$
  select 'EXP-' || to_char(now() at time zone 'Asia/Karachi', 'YYYY')
         || '-' || lpad(nextval('public.voucher_no_seq')::text, 6, '0');
$fn$;

revoke all on function private.next_invoice_no() from public, anon;
revoke all on function private.next_receipt_no() from public, anon;
revoke all on function private.next_voucher_no() from public, anon;
grant execute on function private.next_invoice_no() to authenticated;
grant execute on function private.next_receipt_no() to authenticated;
grant execute on function private.next_voucher_no() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. fee_categories
-- ---------------------------------------------------------------------------

create table if not exists public.fee_categories (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  name        text not null,
  description text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint fee_categories_code_key unique (code),
  constraint fee_categories_name_key unique (name),
  constraint fee_categories_code_check check (code ~ '^[A-Z][A-Z0-9_-]{1,19}$'),
  constraint fee_categories_name_check check (length(btrim(name)) between 2 and 80),
  constraint fee_categories_description_check check (
    description is null or length(btrim(description)) <= 500
  )
);

comment on table public.fee_categories is
  'Fee heads (tuition, admission, transport...). Codes are uppercase and immutable in practice; deactivate instead of deleting.';

create index if not exists fee_categories_active_idx
  on public.fee_categories (is_active, code);

-- ---------------------------------------------------------------------------
-- 3. fee_structures
-- ---------------------------------------------------------------------------
-- What a class is charged per category in a session, with its own effective
-- window. A monthly structure takes its due day from policy when the client
-- does not supply one (fees.default_due_day).

create table if not exists public.fee_structures (
  id               uuid primary key default gen_random_uuid(),
  session_id       uuid not null references public.academic_sessions (id) on delete restrict,
  class_id         uuid not null references public.classes (id) on delete restrict,
  fee_category_id  uuid not null references public.fee_categories (id) on delete restrict,
  amount           numeric(14,2) not null,
  frequency        text not null,
  due_day          smallint,
  effective_from   date not null default (private.business_date()),
  effective_to     date,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint fee_structures_key unique (session_id, class_id, fee_category_id, effective_from),
  constraint fee_structures_amount_check check (amount > 0),
  constraint fee_structures_frequency_check check (
    frequency in ('one_time', 'monthly', 'per_term', 'annual')
  ),
  constraint fee_structures_due_day_check check (due_day is null or due_day between 1 and 28),
  constraint fee_structures_monthly_due_day_check check (
    frequency <> 'monthly' or due_day is not null
  ),
  constraint fee_structures_window_check check (
    effective_to is null or effective_to > effective_from
  )
);

comment on table public.fee_structures is
  'Per session, class and fee category amount with an effective window. A monthly structure needs a due day, filled from fees.default_due_day when not supplied.';

create index if not exists fee_structures_lookup_idx
  on public.fee_structures (session_id, class_id, fee_category_id)
  where is_active;
create index if not exists fee_structures_category_idx
  on public.fee_structures (fee_category_id);

-- ---------------------------------------------------------------------------
-- 4. student_invoices
-- ---------------------------------------------------------------------------
-- Starts as draft. private.issue_invoice() is the only path to 'issued', and it
-- verifies that the item lines add up to the subtotal and that the student
-- actually holds the student role. total_amount is generated, status is derived
-- from allocations.

create table if not exists public.student_invoices (
  id               uuid primary key default gen_random_uuid(),
  student_person_id uuid not null references public.people (id) on delete restrict,
  session_id       uuid not null references public.academic_sessions (id) on delete restrict,
  invoice_no       text not null default (private.next_invoice_no()),
  issue_date       date not null default (private.business_date()),
  due_date         date not null,
  subtotal         numeric(14,2) not null,
  discount_amount  numeric(14,2) not null default 0,
  fine_amount      numeric(14,2) not null default 0,
  total_amount     numeric(14,2) generated always as
                     (subtotal - discount_amount + fine_amount) stored,
  status           text not null default 'draft',
  generation_key   text,
  void_reason      text,
  voided_by        uuid references public.people (id) on delete set null,
  created_by       uuid not null references public.people (id) on delete restrict,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint student_invoices_invoice_no_key unique (invoice_no),
  constraint student_invoices_invoice_no_check check (
    invoice_no ~ '^INV-[0-9]{4}-[0-9]{6}$'
  ),
  constraint student_invoices_due_date_check check (due_date >= issue_date),
  constraint student_invoices_subtotal_check check (subtotal >= 0),
  constraint student_invoices_discount_check check (
    discount_amount >= 0 and discount_amount <= subtotal
  ),
  constraint student_invoices_fine_check check (fine_amount >= 0),
  constraint student_invoices_total_check check (total_amount >= 0),
  constraint student_invoices_status_check check (
    status in ('draft', 'issued', 'partially_paid', 'paid', 'void')
  ),
  constraint student_invoices_void_check check (
    status <> 'void' or (void_reason is not null and voided_by is not null)
  ),
  constraint student_invoices_generation_key_check check (
    generation_key is null or length(btrim(generation_key)) between 3 and 120
  )
);

comment on table public.student_invoices is
  'Student fee invoice. total_amount is generated; status is derived from net allocations; issue only through private.issue_invoice().';

create unique index if not exists student_invoices_generation_key_key
  on public.student_invoices (generation_key) where generation_key is not null;
create index if not exists student_invoices_student_status_idx
  on public.student_invoices (student_person_id, status);
create index if not exists student_invoices_session_status_idx
  on public.student_invoices (session_id, status);
create index if not exists student_invoices_due_idx
  on public.student_invoices (due_date) where status <> 'paid';

-- ---------------------------------------------------------------------------
-- 5. invoice_items
-- ---------------------------------------------------------------------------
-- The printed lines. Editable only while the invoice is draft; the issue
-- function compares their sum with the subtotal, so a printed total always
-- matches its lines.

create table if not exists public.invoice_items (
  id               uuid primary key default gen_random_uuid(),
  invoice_id       uuid not null references public.student_invoices (id) on delete cascade,
  fee_category_id  uuid references public.fee_categories (id) on delete restrict,
  fee_structure_id uuid references public.fee_structures (id) on delete set null,
  description      text not null,
  amount           numeric(14,2) not null,
  created_at       timestamptz not null default now(),
  constraint invoice_items_amount_check check (amount > 0),
  constraint invoice_items_description_check check (
    length(btrim(description)) between 2 and 200
  ),
  constraint invoice_items_line_key
    unique nulls not distinct (invoice_id, fee_category_id, description)
);

comment on table public.invoice_items is
  'Invoice lines. Editable only while the parent invoice is draft; locked once issued.';

create index if not exists invoice_items_invoice_idx
  on public.invoice_items (invoice_id);
create index if not exists invoice_items_category_idx
  on public.invoice_items (fee_category_id);

-- ---------------------------------------------------------------------------
-- 6. payments
-- ---------------------------------------------------------------------------
-- A receipt of money from a student or their guardian. It deliberately carries
-- no invoice_id: allocations decide which invoices it settles.

create table if not exists public.payments (
  id                 uuid primary key default gen_random_uuid(),
  student_person_id  uuid not null references public.people (id) on delete restrict,
  paid_by_person_id  uuid references public.people (id) on delete set null,
  receipt_no         text not null default (private.next_receipt_no()),
  amount             numeric(14,2) not null,
  payment_method     text not null,
  reference_no       text,
  paid_at            timestamptz not null default now(),
  received_by        uuid not null references public.people (id) on delete restrict,
  status             text not null default 'received',
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint payments_receipt_no_key unique (receipt_no),
  constraint payments_receipt_no_check check (
    receipt_no ~ '^RCP-[0-9]{4}-[0-9]{6}$'
  ),
  constraint payments_amount_check check (amount > 0),
  constraint payments_method_check check (
    payment_method in ('cash', 'bank_transfer', 'card', 'cheque', 'online', 'other')
  ),
  constraint payments_reference_check check (
    payment_method in ('cash', 'cheque') or reference_no is not null
  ),
  constraint payments_status_check check (
    status in ('received', 'cleared', 'bounced', 'reversed', 'void')
  ),
  constraint payments_payer_check check (
    paid_by_person_id is null or paid_by_person_id <> student_person_id
  ),
  constraint payments_notes_check check (
    notes is null or length(btrim(notes)) <= 500
  )
);

comment on table public.payments is
  'Money received. No invoice_id: payment_allocations links a receipt to one or more invoices. Reversed, never deleted.';

create index if not exists payments_student_paid_idx
  on public.payments (student_person_id, paid_at desc);
create index if not exists payments_status_paid_idx
  on public.payments (status, paid_at);
create index if not exists payments_receiver_idx
  on public.payments (received_by, paid_at);

-- ---------------------------------------------------------------------------
-- 7. payment_allocations — append-only
-- ---------------------------------------------------------------------------
-- Positive rows apply money to an invoice; negative rows release money and must
-- name the approved reversal that authorised them. There is no UPDATE or DELETE
-- path: a correction is another row.

create table if not exists public.payment_allocations (
  id                uuid primary key default gen_random_uuid(),
  payment_id        uuid not null references public.payments (id) on delete restrict,
  invoice_id        uuid not null references public.student_invoices (id) on delete restrict,
  allocated_amount  numeric(14,2) not null,
  reversal_id       uuid,
  allocated_by      uuid not null references public.people (id) on delete restrict,
  allocated_at      timestamptz not null default now(),
  constraint payment_allocations_nonzero_check check (allocated_amount <> 0),
  constraint payment_allocations_sign_check check (
    (allocated_amount > 0 and reversal_id is null)
    or (allocated_amount < 0 and reversal_id is not null)
  ),
  constraint payment_allocations_key
    unique nulls not distinct (payment_id, invoice_id, reversal_id)
);

comment on table public.payment_allocations is
  'Append-only payment to invoice link. Positive rows allocate, negative rows release against an approved reversal. No UPDATE or DELETE policy.';

create index if not exists payment_allocations_payment_idx
  on public.payment_allocations (payment_id);
create index if not exists payment_allocations_invoice_idx
  on public.payment_allocations (invoice_id);
create index if not exists payment_allocations_reversal_idx
  on public.payment_allocations (reversal_id) where reversal_id is not null;

-- ---------------------------------------------------------------------------
-- 8. payment_reversals
-- ---------------------------------------------------------------------------
-- A request is capped so that approved plus pending reversals never exceed the
-- receipt. Approval is an admin/principal decision and writes the negative
-- allocations itself.

create table if not exists public.payment_reversals (
  id             uuid primary key default gen_random_uuid(),
  payment_id     uuid not null references public.payments (id) on delete restrict,
  amount         numeric(14,2) not null,
  reason         text not null,
  status         text not null default 'pending',
  requested_by   uuid not null references public.people (id) on delete restrict,
  approved_by    uuid references public.people (id) on delete set null,
  approved_at    timestamptz,
  created_at     timestamptz not null default now(),
  constraint payment_reversals_amount_check check (amount > 0),
  constraint payment_reversals_reason_check check (length(btrim(reason)) >= 10),
  constraint payment_reversals_status_check check (
    status in ('pending', 'approved', 'rejected')
  ),
  constraint payment_reversals_separation_check check (
    approved_by is null or approved_by <> requested_by
  ),
  constraint payment_reversals_approval_check check (
    status <> 'approved'
    or (approved_by is not null and approved_at is not null)
  )
);

comment on table public.payment_reversals is
  'Requested, capped, approved money reversal. Approval creates the negative allocations and is the only way to release allocated money.';

create index if not exists payment_reversals_payment_idx
  on public.payment_reversals (payment_id);
create index if not exists payment_reversals_pending_idx
  on public.payment_reversals (status) where status = 'pending';

-- ---------------------------------------------------------------------------
-- 9. expense_categories and expenses
-- ---------------------------------------------------------------------------

create table if not exists public.expense_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_categories_name_key unique (name),
  constraint expense_categories_name_check check (length(btrim(name)) between 2 and 80)
);

comment on table public.expense_categories is
  'Expense heads, so reports group consistently instead of free-text categories.';

create table if not exists public.expenses (
  id                  uuid primary key default gen_random_uuid(),
  voucher_no          text not null default (private.next_voucher_no()),
  expense_category_id uuid not null references public.expense_categories (id) on delete restrict,
  description         text not null,
  amount              numeric(14,2) not null,
  expense_date        date not null default (private.business_date()),
  paid_to             text,
  payment_method      text not null,
  reference_no        text,
  status              text not null default 'draft',
  created_by          uuid not null references public.people (id) on delete restrict,
  approved_by         uuid references public.people (id) on delete set null,
  approved_at         timestamptz,
  void_reason         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint expenses_voucher_no_key unique (voucher_no),
  constraint expenses_voucher_no_check check (
    voucher_no ~ '^EXP-[0-9]{4}-[0-9]{6}$'
  ),
  constraint expenses_amount_check check (amount > 0),
  constraint expenses_description_check check (
    length(btrim(description)) between 3 and 500
  ),
  constraint expenses_method_check check (
    payment_method in ('cash', 'bank_transfer', 'card', 'cheque', 'online', 'other')
  ),
  constraint expenses_reference_check check (
    payment_method in ('cash', 'cheque') or reference_no is not null
  ),
  constraint expenses_status_check check (
    status in ('draft', 'pending_approval', 'approved', 'paid', 'void')
  ),
  constraint expenses_approval_check check (
    status not in ('approved', 'paid')
    or (approved_by is not null and approved_at is not null)
  ),
  constraint expenses_separation_check check (
    approved_by is null or approved_by <> created_by
  ),
  constraint expenses_void_check check (
    status <> 'void' or (void_reason is not null and length(btrim(void_reason)) >= 10)
  ),
  constraint expenses_paid_to_check check (
    paid_to is null or length(btrim(paid_to)) between 2 and 120
  )
);

comment on table public.expenses is
  'Institution spending. Accountant/admin draft it, admin/principal approve it; approved or paid rows are frozen and voided instead of edited.';

create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_status_idx on public.expenses (status);
create index if not exists expenses_category_date_idx
  on public.expenses (expense_category_id, expense_date);

-- ---------------------------------------------------------------------------
-- 10. Deferred foreign key: payment_allocations.reversal_id
-- ---------------------------------------------------------------------------
-- Declared after payment_reversals exists.

do $do$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'payment_allocations_reversal_id_fkey'
      and conrelid = 'public.payment_allocations'::regclass
  ) then
    alter table public.payment_allocations
      add constraint payment_allocations_reversal_id_fkey
      foreign key (reversal_id) references public.payment_reversals (id) on delete restrict;
  end if;
end;
$do$;

-- ---------------------------------------------------------------------------
-- 11. Guard triggers
-- ---------------------------------------------------------------------------

-- A monthly fee structure without a due day takes fees.default_due_day.
create or replace function private.fn_fill_fee_structure_due_day()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.frequency = 'monthly' and new.due_day is null then
    new.due_day := coalesce(private.setting_int('fees.default_due_day'), 10)::smallint;
  end if;

  if new.due_day is not null and (new.due_day < 1 or new.due_day > 28) then
    raise exception 'due_day must be between 1 and 28' using errcode = '23514';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_fill_fee_structure_due_day() from public, anon, authenticated;

-- due_date comes from policy when the client does not supply one.
create or replace function private.fn_fill_invoice_due_date()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.due_date is null then
    new.due_date := new.issue_date
      + coalesce(private.setting_int('fees.invoice_due_days'), 14)::int;
  end if;

  if new.due_date < new.issue_date then
    raise exception 'due_date cannot be before issue_date' using errcode = '23514';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_fill_invoice_due_date() from public, anon, authenticated;

-- The discount ceiling is a policy value. An accountant may not exceed it; only
-- an admin or principal may. A service-role/seed write (no auth person) passes.
create or replace function private.fn_check_invoice_discount()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_limit   numeric;
  v_allowed numeric;
begin
  if new.discount_amount = 0 then
    return new;
  end if;

  if private.current_person_id() is null
     or private.is_any_role(array['admin', 'principal', 'vice_principal']::text[]) then
    return new;
  end if;

  v_limit := coalesce(private.setting_numeric('fees.discount_limit_percent'), 10);
  v_allowed := round(new.subtotal * v_limit / 100.0, 2);

  if new.discount_amount > v_allowed then
    raise exception 'discount % exceeds the %%% policy ceiling (maximum %)',
      new.discount_amount, v_limit, v_allowed
      using errcode = '42501';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_check_invoice_discount() from public, anon, authenticated;

-- Once an invoice leaves draft, its identity and amounts are frozen. Only the
-- derived status, the void fields and updated_at may change after that.
create or replace function private.fn_guard_invoice()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if old.status <> 'draft' then
    if new.student_person_id is distinct from old.student_person_id
       or new.session_id is distinct from old.session_id
       or new.invoice_no is distinct from old.invoice_no
       or new.issue_date is distinct from old.issue_date
       or new.due_date is distinct from old.due_date
       or new.subtotal is distinct from old.subtotal
       or new.discount_amount is distinct from old.discount_amount
       or new.fine_amount is distinct from old.fine_amount
       or new.generation_key is distinct from old.generation_key
       or new.created_by is distinct from old.created_by then
      raise exception 'an invoice that is no longer draft cannot change its amounts or identity'
        using errcode = '42501';
    end if;
  end if;

  if old.status = 'void' and new.status <> 'void' then
    raise exception 'a void invoice cannot be reopened' using errcode = '42501';
  end if;

  if old.status = 'draft' and new.status not in ('draft', 'issued', 'void') then
    raise exception 'a draft invoice can only be issued or voided' using errcode = '22023';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_guard_invoice() from public, anon, authenticated;

-- Items exist only while the parent invoice is draft.
create or replace function private.fn_guard_invoice_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_status text;
begin
  select i.status into v_status
  from public.student_invoices i
  where i.id = coalesce(new.invoice_id, old.invoice_id);

  if v_status is distinct from 'draft' then
    raise exception 'invoice items can only be changed while the invoice is draft'
      using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$fn$;

revoke all on function private.fn_guard_invoice_item() from public, anon, authenticated;

-- Payment time sanity and immutability. Amount, receipt number, student and the
-- received-by person never change; status may move only along documented edges.
create or replace function private.fn_guard_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if tg_op = 'INSERT' then
    if new.paid_at > now() + interval '1 day' then
      raise exception 'paid_at cannot be more than a day in the future' using errcode = '23514';
    end if;
    return new;
  end if;

  if new.student_person_id is distinct from old.student_person_id
     or new.paid_by_person_id is distinct from old.paid_by_person_id
     or new.receipt_no is distinct from old.receipt_no
     or new.amount is distinct from old.amount
     or new.payment_method is distinct from old.payment_method
     or new.reference_no is distinct from old.reference_no
     or new.paid_at is distinct from old.paid_at
     or new.received_by is distinct from old.received_by
     or new.created_at is distinct from old.created_at then
    raise exception 'a payment amount, receipt, payer and time are immutable; reverse it instead'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status = 'received' and new.status in ('cleared', 'bounced', 'void', 'reversed'))
      or (old.status = 'cleared' and new.status in ('reversed', 'void'))
      or (old.status = 'bounced' and new.status = 'void')
      or (old.status = 'reversed' and new.status = 'void')
    ) then
      raise exception 'payment status cannot move from % to %', old.status, new.status
        using errcode = '22023';
    end if;
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_guard_payment() from public, anon, authenticated;

-- Allocation invariants. Rows are locked in insert order so two concurrent
-- allocations against one invoice or receipt cannot both pass the cap check.
create or replace function private.fn_validate_allocation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_payment public.payments;
  v_invoice public.student_invoices;
  v_reversal public.payment_reversals;
  v_payment_net numeric;
  v_invoice_net numeric;
begin
  select p.* into v_payment
  from public.payments p
  where p.id = new.payment_id
  for update;

  if not found then
    raise exception 'payment % does not exist', new.payment_id using errcode = '23503';
  end if;

  select i.* into v_invoice
  from public.student_invoices i
  where i.id = new.invoice_id
  for update;

  if not found then
    raise exception 'invoice % does not exist', new.invoice_id using errcode = '23503';
  end if;

  if v_invoice.student_person_id <> v_payment.student_person_id then
    raise exception 'a payment can only settle invoices of its own student'
      using errcode = '23514';
  end if;

  select coalesce(sum(a.allocated_amount), 0)
    into v_payment_net
  from public.payment_allocations a
  where a.payment_id = new.payment_id
    and a.id <> new.id;

  select coalesce(sum(a.allocated_amount), 0)
    into v_invoice_net
  from public.payment_allocations a
  where a.invoice_id = new.invoice_id
    and a.id <> new.id;

  if new.allocated_amount > 0 then
    if v_payment.status not in ('received', 'cleared') then
      raise exception 'payment % is % and cannot receive money', v_payment.id, v_payment.status
        using errcode = '22023';
    end if;

    if v_invoice.status in ('draft', 'void', 'paid') then
      raise exception 'invoice % is % and cannot take a new allocation', v_invoice.id, v_invoice.status
        using errcode = '22023';
    end if;

    if v_payment_net + new.allocated_amount > v_payment.amount then
      raise exception 'allocation % exceeds the remaining receipt amount %',
        new.allocated_amount, v_payment.amount - v_payment_net
        using errcode = '23514';
    end if;

    if v_invoice_net + new.allocated_amount > v_invoice.total_amount then
      raise exception 'allocation % exceeds the invoice balance %',
        new.allocated_amount, v_invoice.total_amount - v_invoice_net
        using errcode = '23514';
    end if;
  else
    select r.* into v_reversal
    from public.payment_reversals r
    where r.id = new.reversal_id;

    if not found or v_reversal.status <> 'approved' then
      raise exception 'a negative allocation needs an approved reversal' using errcode = '22023';
    end if;

    if v_reversal.payment_id <> new.payment_id then
      raise exception 'the reversal belongs to a different payment' using errcode = '23514';
    end if;

    if v_payment_net + new.allocated_amount < 0 then
      raise exception 'reversal % exceeds the money still allocated on the receipt',
        new.allocated_amount using errcode = '23514';
    end if;

    if v_invoice_net + new.allocated_amount < 0 then
      raise exception 'reversal % exceeds the money still allocated on the invoice',
        new.allocated_amount using errcode = '23514';
    end if;
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_validate_allocation() from public, anon, authenticated;

-- Reversal requests are capped on approved + pending, so several requests
-- cannot stack beyond the receipt.
create or replace function private.fn_validate_reversal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_payment public.payments;
  v_reserved numeric;
begin
  select p.* into v_payment
  from public.payments p
  where p.id = new.payment_id
  for update;

  if not found then
    raise exception 'payment % does not exist', new.payment_id using errcode = '23503';
  end if;

  if v_payment.status = 'void' then
    raise exception 'a void payment cannot be reversed' using errcode = '22023';
  end if;

  if v_payment.status = 'reversed' and new.status = 'pending' then
    raise exception 'this payment is already fully reversed' using errcode = '22023';
  end if;

  select coalesce(sum(r.amount), 0)
    into v_reserved
  from public.payment_reversals r
  where r.payment_id = new.payment_id
    and r.id <> new.id
    and r.status in ('pending', 'approved');

  if v_reserved + new.amount > v_payment.amount then
    raise exception 'reversals would exceed the receipt: % requested of %',
      v_reserved + new.amount, v_payment.amount
      using errcode = '23514';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_validate_reversal() from public, anon, authenticated;

-- Expense date sanity, approval separation and the freeze after approval.
create or replace function private.fn_guard_expense()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if tg_op = 'INSERT' then
    if new.expense_date > private.business_date() then
      raise exception 'expense_date cannot be in the future' using errcode = '23514';
    end if;
    return new;
  end if;

  if old.status in ('approved', 'paid') and new.status <> 'void' then
    if new.amount is distinct from old.amount
       or new.expense_category_id is distinct from old.expense_category_id
       or new.expense_date is distinct from old.expense_date
       or new.description is distinct from old.description
       or new.paid_to is distinct from old.paid_to
       or new.payment_method is distinct from old.payment_method
       or new.reference_no is distinct from old.reference_no
       or new.created_by is distinct from old.created_by
       or new.approved_by is distinct from old.approved_by
       or new.approved_at is distinct from old.approved_at then
      raise exception 'an approved or paid expense is frozen; void it instead'
        using errcode = '42501';
    end if;
  end if;

  if new.expense_date > private.business_date() then
    raise exception 'expense_date cannot be in the future' using errcode = '23514';
  end if;

  return new;
end;
$fn$;

revoke all on function private.fn_guard_expense() from public, anon, authenticated;

drop trigger if exists fee_structures_fill_due_day on public.fee_structures;
create trigger fee_structures_fill_due_day
  before insert or update on public.fee_structures
  for each row execute function private.fn_fill_fee_structure_due_day();

drop trigger if exists fee_structures_set_updated_at on public.fee_structures;
create trigger fee_structures_set_updated_at
  before update on public.fee_structures
  for each row execute function private.set_updated_at();

drop trigger if exists student_invoices_fill_due_date on public.student_invoices;
create trigger student_invoices_fill_due_date
  before insert on public.student_invoices
  for each row execute function private.fn_fill_invoice_due_date();

drop trigger if exists student_invoices_discount_check on public.student_invoices;
create trigger student_invoices_discount_check
  before insert or update on public.student_invoices
  for each row execute function private.fn_check_invoice_discount();

drop trigger if exists student_invoices_guard on public.student_invoices;
create trigger student_invoices_guard
  before update on public.student_invoices
  for each row execute function private.fn_guard_invoice();

drop trigger if exists student_invoices_set_updated_at on public.student_invoices;
create trigger student_invoices_set_updated_at
  before update on public.student_invoices
  for each row execute function private.set_updated_at();

drop trigger if exists invoice_items_guard on public.invoice_items;
create trigger invoice_items_guard
  before insert or update or delete on public.invoice_items
  for each row execute function private.fn_guard_invoice_item();

drop trigger if exists payments_guard on public.payments;
create trigger payments_guard
  before insert or update on public.payments
  for each row execute function private.fn_guard_payment();

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function private.set_updated_at();

drop trigger if exists payment_allocations_validate on public.payment_allocations;
create trigger payment_allocations_validate
  before insert on public.payment_allocations
  for each row execute function private.fn_validate_allocation();

drop trigger if exists payment_reversals_validate on public.payment_reversals;
create trigger payment_reversals_validate
  before insert or update on public.payment_reversals
  for each row execute function private.fn_validate_reversal();

drop trigger if exists expenses_guard on public.expenses;
create trigger expenses_guard
  before insert or update on public.expenses
  for each row execute function private.fn_guard_expense();

drop trigger if exists expenses_set_updated_at on public.expenses;
create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function private.set_updated_at();

drop trigger if exists fee_categories_set_updated_at on public.fee_categories;
create trigger fee_categories_set_updated_at
  before update on public.fee_categories
  for each row execute function private.set_updated_at();

drop trigger if exists expense_categories_set_updated_at on public.expense_categories;
create trigger expense_categories_set_updated_at
  before update on public.expense_categories
  for each row execute function private.set_updated_at();

-- Audit the money tables. fn_audit_row() never stores secrets and records the
-- acting person; seed/function writes without a session record a null actor.
drop trigger if exists fee_structures_audit on public.fee_structures;
create trigger fee_structures_audit
  after insert or update or delete on public.fee_structures
  for each row execute function private.fn_audit_row();

drop trigger if exists student_invoices_audit on public.student_invoices;
create trigger student_invoices_audit
  after insert or update or delete on public.student_invoices
  for each row execute function private.fn_audit_row();

drop trigger if exists invoice_items_audit on public.invoice_items;
create trigger invoice_items_audit
  after insert or update or delete on public.invoice_items
  for each row execute function private.fn_audit_row();

drop trigger if exists payments_audit on public.payments;
create trigger payments_audit
  after insert or update or delete on public.payments
  for each row execute function private.fn_audit_row();

drop trigger if exists payment_allocations_audit on public.payment_allocations;
create trigger payment_allocations_audit
  after insert or update or delete on public.payment_allocations
  for each row execute function private.fn_audit_row();

drop trigger if exists payment_reversals_audit on public.payment_reversals;
create trigger payment_reversals_audit
  after insert or update or delete on public.payment_reversals
  for each row execute function private.fn_audit_row();

drop trigger if exists expenses_audit on public.expenses;
create trigger expenses_audit
  after insert or update or delete on public.expenses
  for each row execute function private.fn_audit_row();

-- ---------------------------------------------------------------------------
-- 12. Invoice maths
-- ---------------------------------------------------------------------------

create or replace function private.invoice_balance(p_invoice_id uuid)
returns table (
  invoice_id      uuid,
  total_amount    numeric,
  net_allocated   numeric,
  balance         numeric
)
language sql
stable
security definer
set search_path = ''
as $fn$
  select i.id,
         i.total_amount,
         coalesce(sum(a.allocated_amount), 0),
         i.total_amount - coalesce(sum(a.allocated_amount), 0)
  from public.student_invoices i
  left join public.payment_allocations a on a.invoice_id = i.id
  where i.id = p_invoice_id
  group by i.id, i.total_amount;
$fn$;

comment on function private.invoice_balance(uuid) is
  'Total, net allocated and outstanding balance for one invoice. Net allocation is the sum of positive allocations minus approved reversals.';

-- Status is derived, never typed. Called after every allocation change.
create or replace function private.recalc_invoice_status(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_invoice public.student_invoices;
  v_net     numeric;
begin
  select i.* into v_invoice
  from public.student_invoices i
  where i.id = p_invoice_id
  for update;

  if not found or v_invoice.status in ('draft', 'void') then
    return;
  end if;

  select coalesce(sum(a.allocated_amount), 0)
    into v_net
  from public.payment_allocations a
  where a.invoice_id = p_invoice_id;

  update public.student_invoices
     set status = case
                    when v_net <= 0 then 'issued'
                    when v_net >= v_invoice.total_amount then 'paid'
                    else 'partially_paid'
                  end
   where id = p_invoice_id;
end;
$fn$;

comment on function private.recalc_invoice_status(uuid) is
  'Derives draft/issued/partially_paid/paid/void status from net allocations. Never touches a draft or void invoice.';

create or replace function private.fn_recalc_invoice_after_allocation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  perform private.recalc_invoice_status(coalesce(new.invoice_id, old.invoice_id));
  return coalesce(new, old);
end;
$fn$;

revoke all on function private.invoice_balance(uuid) from public, anon;
revoke all on function private.recalc_invoice_status(uuid) from public, anon, authenticated;
revoke all on function private.fn_recalc_invoice_after_allocation() from public, anon, authenticated;
grant execute on function private.invoice_balance(uuid) to authenticated;

drop trigger if exists payment_allocations_recalc on public.payment_allocations;
create trigger payment_allocations_recalc
  after insert on public.payment_allocations
  for each row execute function private.fn_recalc_invoice_after_allocation();

-- ---------------------------------------------------------------------------
-- 13. Invoice lifecycle functions
-- ---------------------------------------------------------------------------

create or replace function private.issue_invoice(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor   uuid := private.current_person_id();
  v_invoice public.student_invoices;
  v_lines   numeric;
  v_limit   numeric;
  v_allowed numeric;
begin
  if v_actor is null
     or not private.is_any_role(array['admin', 'accountant', 'principal']::text[]) then
    raise exception 'only an active admin, accountant or principal can issue an invoice'
      using errcode = '42501';
  end if;

  select i.* into v_invoice
  from public.student_invoices i
  where i.id = p_invoice_id
  for update;

  if not found then
    raise exception 'invoice % does not exist', p_invoice_id using errcode = '23503';
  end if;

  if v_invoice.status <> 'draft' then
    raise exception 'only a draft invoice can be issued (invoice is %)', v_invoice.status
      using errcode = '22023';
  end if;

  if v_invoice.subtotal <= 0 then
    raise exception 'an invoice needs a positive subtotal' using errcode = '23514';
  end if;

  select coalesce(sum(it.amount), 0)
    into v_lines
  from public.invoice_items it
  where it.invoice_id = p_invoice_id;

  if v_lines <> v_invoice.subtotal then
    raise exception 'invoice lines total % but the subtotal is %', v_lines, v_invoice.subtotal
      using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.person_roles r
    where r.person_id = v_invoice.student_person_id
      and r.role = 'student'
      and r.revoked_at is null
  ) then
    raise exception 'the invoice person does not hold an active student role'
      using errcode = '23514';
  end if;

  if not private.is_any_role(array['admin', 'principal', 'vice_principal']::text[]) then
    v_limit := coalesce(private.setting_numeric('fees.discount_limit_percent'), 10);
    v_allowed := round(v_invoice.subtotal * v_limit / 100.0, 2);
    if v_invoice.discount_amount > v_allowed then
      raise exception 'discount % exceeds the %%% policy ceiling (maximum %)',
        v_invoice.discount_amount, v_limit, v_allowed
        using errcode = '42501';
    end if;
  end if;

  if v_invoice.due_date < v_invoice.issue_date then
    raise exception 'due_date cannot be before issue_date' using errcode = '23514';
  end if;

  update public.student_invoices
     set status = 'issued'
   where id = p_invoice_id;
end;
$fn$;

comment on function private.issue_invoice(uuid) is
  'Only path from draft to issued: validates the line total against the subtotal, an active student role and the accountant discount ceiling.';

create or replace function private.void_invoice(p_invoice_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor   uuid := private.current_person_id();
  v_invoice public.student_invoices;
  v_net     numeric;
begin
  if v_actor is null or not private.is_admin_or_principal() then
    raise exception 'only an active admin or principal can void an invoice'
      using errcode = '42501';
  end if;

  if p_reason is null or length(btrim(p_reason)) < 3 then
    raise exception 'a void reason is required' using errcode = '22023';
  end if;

  select i.* into v_invoice
  from public.student_invoices i
  where i.id = p_invoice_id
  for update;

  if not found then
    raise exception 'invoice % does not exist', p_invoice_id using errcode = '23503';
  end if;

  if v_invoice.status = 'void' then
    raise exception 'invoice % is already void', p_invoice_id using errcode = '22023';
  end if;

  select coalesce(sum(a.allocated_amount), 0)
    into v_net
  from public.payment_allocations a
  where a.invoice_id = p_invoice_id;

  if v_net <> 0 then
    raise exception 'invoice % still holds % of allocated money; reverse the payment first',
      p_invoice_id, v_net
      using errcode = '23514';
  end if;

  update public.student_invoices
     set status = 'void',
         void_reason = btrim(p_reason),
         voided_by = v_actor
   where id = p_invoice_id;
end;
$fn$;

comment on function private.void_invoice(uuid, text) is
  'Admin/principal void of an invoice with no allocated money. Voided, never deleted.';

create or replace function private.allocate_payment(
  p_payment_id uuid,
  p_invoice_id uuid,
  p_amount numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor    uuid := private.current_person_id();
  v_payment  public.payments;
  v_invoice  public.student_invoices;
  v_id       uuid;
begin
  select p.* into v_payment
  from public.payments p
  where p.id = p_payment_id;

  if not found then
    raise exception 'payment % does not exist', p_payment_id using errcode = '23503';
  end if;

  select i.* into v_invoice
  from public.student_invoices i
  where i.id = p_invoice_id;

  if not found then
    raise exception 'invoice % does not exist', p_invoice_id using errcode = '23503';
  end if;

  if v_actor is null then
    raise exception 'a signed-in person is required to allocate a payment'
      using errcode = '42501';
  end if;

  if not (
    private.is_any_role(array['admin', 'accountant']::text[])
    or (
      private.parent_of(v_invoice.student_person_id)
      and v_payment.paid_by_person_id = v_actor
    )
  ) then
    raise exception 'only the accountant, an admin or the paying guardian can allocate this payment'
      using errcode = '42501';
  end if;

  insert into public.payment_allocations
    (payment_id, invoice_id, allocated_amount, allocated_by)
  values
    (p_payment_id, p_invoice_id, p_amount, v_actor)
  returning id into v_id;

  return v_id;
end;
$fn$;

comment on function private.allocate_payment(uuid, uuid, numeric) is
  'The only positive allocation path. RLS denies direct inserts; caps and same-student rule are enforced by the allocation trigger.';

create or replace function private.approve_reversal(p_reversal_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_actor     uuid := private.current_person_id();
  v_reversal  public.payment_reversals;
  v_left      numeric;
  v_take      numeric;
  v_net       numeric;
  v_rows      integer := 0;
  r           record;
begin
  if v_actor is null or not private.is_admin_or_principal() then
    raise exception 'only an active admin or principal can approve a reversal'
      using errcode = '42501';
  end if;

  select rr.* into v_reversal
  from public.payment_reversals rr
  where rr.id = p_reversal_id
  for update;

  if not found then
    raise exception 'reversal % does not exist', p_reversal_id using errcode = '23503';
  end if;

  if v_reversal.status <> 'pending' then
    raise exception 'only a pending reversal can be approved (it is %)', v_reversal.status
      using errcode = '22023';
  end if;

  if v_reversal.requested_by = v_actor then
    raise exception 'a person cannot approve their own reversal' using errcode = '42501';
  end if;

  v_left := v_reversal.amount;

  -- Mark the reversal approved first, so the negative allocations it creates
  -- pass their own trigger (which requires an approved reversal). The whole
  -- function is one transaction, so a failed allocation rolls this back.
  update public.payment_reversals
     set status = 'approved',
         approved_by = v_actor,
         approved_at = now()
   where id = p_reversal_id;

  -- Release money from the invoices that still hold it, oldest allocation first.
  for r in
    select a.invoice_id, sum(a.allocated_amount) as net
    from public.payment_allocations a
    where a.payment_id = v_reversal.payment_id
    group by a.invoice_id
    having sum(a.allocated_amount) > 0
    order by min(a.allocated_at), a.invoice_id
  loop
    exit when v_left <= 0;
    v_take := least(v_left, r.net);
    v_net := round(v_take, 2);

    insert into public.payment_allocations
      (payment_id, invoice_id, allocated_amount, reversal_id, allocated_by)
    values
      (v_reversal.payment_id, r.invoice_id, -v_net, p_reversal_id, v_actor);

    v_left := v_left - v_net;
    v_rows := v_rows + 1;
  end loop;

  if v_left > 0 then
    raise exception 'only % of the requested % is still allocated on this receipt',
      v_reversal.amount - v_left, v_reversal.amount
      using errcode = '23514';
  end if;

  select coalesce(sum(a.allocated_amount), 0)
    into v_net
  from public.payment_allocations a
  where a.payment_id = v_reversal.payment_id;

  if v_net <= 0 then
    update public.payments set status = 'reversed' where id = v_reversal.payment_id;
  end if;

  return v_rows;
end;
$fn$;

comment on function private.approve_reversal(uuid) is
  'Admin/principal approval: creates the negative allocations (oldest invoice first), marks the approval and fully reverses the receipt when nothing is left allocated.';

-- ---------------------------------------------------------------------------
-- 14. Public wrappers (PostgREST exposes public only)
-- ---------------------------------------------------------------------------

create or replace function public.issue_invoice(p_invoice_id uuid)
returns void
language sql
security definer
set search_path = ''
as $fn$
  select private.issue_invoice(p_invoice_id);
$fn$;

create or replace function public.void_invoice(p_invoice_id uuid, p_reason text)
returns void
language sql
security definer
set search_path = ''
as $fn$
  select private.void_invoice(p_invoice_id, p_reason);
$fn$;

create or replace function public.allocate_payment(
  p_payment_id uuid,
  p_invoice_id uuid,
  p_amount numeric
)
returns uuid
language sql
security definer
set search_path = ''
as $fn$
  select private.allocate_payment(p_payment_id, p_invoice_id, p_amount);
$fn$;

create or replace function public.approve_reversal(p_reversal_id uuid)
returns integer
language sql
security definer
set search_path = ''
as $fn$
  select private.approve_reversal(p_reversal_id);
$fn$;

revoke all on function private.issue_invoice(uuid) from public, anon, authenticated;
revoke all on function private.void_invoice(uuid, text) from public, anon, authenticated;
revoke all on function private.allocate_payment(uuid, uuid, numeric) from public, anon, authenticated;
revoke all on function private.approve_reversal(uuid) from public, anon, authenticated;

revoke all on function public.issue_invoice(uuid) from public, anon;
revoke all on function public.void_invoice(uuid, text) from public, anon;
revoke all on function public.allocate_payment(uuid, uuid, numeric) from public, anon;
revoke all on function public.approve_reversal(uuid) from public, anon;

grant execute on function public.issue_invoice(uuid) to authenticated;
grant execute on function public.void_invoice(uuid, text) to authenticated;
grant execute on function public.allocate_payment(uuid, uuid, numeric) to authenticated;
grant execute on function public.approve_reversal(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 15. Row level security
-- ---------------------------------------------------------------------------
-- Money is invisible to anon, teachers and security. Students and verified
-- parents read their own rows; accountants, admins and principals read all.
-- There is no DELETE policy anywhere.

alter table public.fee_categories enable row level security;
alter table public.fee_structures enable row level security;
alter table public.student_invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.payment_reversals enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;

revoke all on table public.fee_categories from anon, authenticated;
revoke all on table public.fee_structures from anon, authenticated;
revoke all on table public.student_invoices from anon, authenticated;
revoke all on table public.invoice_items from anon, authenticated;
revoke all on table public.payments from anon, authenticated;
revoke all on table public.payment_allocations from anon, authenticated;
revoke all on table public.payment_reversals from anon, authenticated;
revoke all on table public.expense_categories from anon, authenticated;
revoke all on table public.expenses from anon, authenticated;

grant select, insert, update on table public.fee_categories to authenticated;
grant select, insert, update on table public.fee_structures to authenticated;
grant select, insert on table public.student_invoices to authenticated;
grant select, insert, update, delete on table public.invoice_items to authenticated;
grant select, insert on table public.payments to authenticated;
grant select on table public.payment_allocations to authenticated;
grant select, insert on table public.payment_reversals to authenticated;
grant select, insert, update on table public.expense_categories to authenticated;
grant select, insert, update on table public.expenses to authenticated;

-- fee_categories: everyone signed in reads the heads; office writes.
drop policy if exists fee_categories_select on public.fee_categories;
create policy fee_categories_select on public.fee_categories
  for select to authenticated
  using (true);

drop policy if exists fee_categories_insert on public.fee_categories;
create policy fee_categories_insert on public.fee_categories
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

drop policy if exists fee_categories_update on public.fee_categories;
create policy fee_categories_update on public.fee_categories
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

-- fee_structures: office reads all; a student or verified parent reads only the
-- structures of their own active enrollment.
drop policy if exists fee_structures_select on public.fee_structures;
create policy fee_structures_select on public.fee_structures
  for select to authenticated
  using (
    (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
    or exists (
      select 1
      from public.enrollments e
      where e.session_id = fee_structures.session_id
        and e.class_id = fee_structures.class_id
        and e.status = 'active'
        and (
          e.student_person_id = (select private.current_person_id())
          or (select private.parent_of(e.student_person_id))
        )
    )
  );

drop policy if exists fee_structures_insert on public.fee_structures;
create policy fee_structures_insert on public.fee_structures
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

drop policy if exists fee_structures_update on public.fee_structures;
create policy fee_structures_update on public.fee_structures
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

-- student_invoices: student own, verified parent, office.
drop policy if exists student_invoices_select on public.student_invoices;
create policy student_invoices_select on public.student_invoices
  for select to authenticated
  using (
    student_person_id = (select private.current_person_id())
    or (select private.parent_of(student_person_id))
    or (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
  );

drop policy if exists student_invoices_insert on public.student_invoices;
create policy student_invoices_insert on public.student_invoices
  for insert to authenticated
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and created_by = (select private.current_person_id())
    and status = 'draft'
  );

-- invoice_items: visible exactly when the parent invoice is; writable only while
-- draft by the office. Teachers and students have no write path.
drop policy if exists invoice_items_select on public.invoice_items;
create policy invoice_items_select on public.invoice_items
  for select to authenticated
  using (
    exists (
      select 1 from public.student_invoices i
      where i.id = invoice_items.invoice_id
        and (
          i.student_person_id = (select private.current_person_id())
          or (select private.parent_of(i.student_person_id))
          or (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
        )
    )
  );

drop policy if exists invoice_items_insert on public.invoice_items;
create policy invoice_items_insert on public.invoice_items
  for insert to authenticated
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and exists (
      select 1 from public.student_invoices i
      where i.id = invoice_items.invoice_id and i.status = 'draft'
    )
  );

drop policy if exists invoice_items_update on public.invoice_items;
create policy invoice_items_update on public.invoice_items
  for update to authenticated
  using (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and exists (
      select 1 from public.student_invoices i
      where i.id = invoice_items.invoice_id and i.status = 'draft'
    )
  )
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and exists (
      select 1 from public.student_invoices i
      where i.id = invoice_items.invoice_id and i.status = 'draft'
    )
  );

drop policy if exists invoice_items_delete on public.invoice_items;
create policy invoice_items_delete on public.invoice_items
  for delete to authenticated
  using (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and exists (
      select 1 from public.student_invoices i
      where i.id = invoice_items.invoice_id and i.status = 'draft'
    )
  );

-- payments: student own, verified parent, office. Only the office receives money,
-- and received_by must be the signed-in person.
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments
  for select to authenticated
  using (
    student_person_id = (select private.current_person_id())
    or (select private.parent_of(student_person_id))
    or (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
  );

drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments
  for insert to authenticated
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and received_by = (select private.current_person_id())
    and status in ('received', 'cleared')
  );

-- payment_allocations: read with the payment; writes only through
-- private.allocate_payment()/private.approve_reversal() (no INSERT grant).
drop policy if exists payment_allocations_select on public.payment_allocations;
create policy payment_allocations_select on public.payment_allocations
  for select to authenticated
  using (
    exists (
      select 1 from public.payments p
      where p.id = payment_allocations.payment_id
        and (
          p.student_person_id = (select private.current_person_id())
          or (select private.parent_of(p.student_person_id))
          or (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
        )
    )
  );

-- payment_reversals: office only. Approval goes through the function; the
-- UPDATE grant exists for nothing else, so column/state guards still apply.
drop policy if exists payment_reversals_select on public.payment_reversals;
create policy payment_reversals_select on public.payment_reversals
  for select to authenticated
  using ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

drop policy if exists payment_reversals_insert on public.payment_reversals;
create policy payment_reversals_insert on public.payment_reversals
  for insert to authenticated
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and requested_by = (select private.current_person_id())
    and status = 'pending'
  );

drop policy if exists payment_reversals_update on public.payment_reversals;
create policy payment_reversals_update on public.payment_reversals
  for update to authenticated
  using ((select private.is_admin_or_principal()))
  with check ((select private.is_admin_or_principal()));

-- expense_categories: office only.
drop policy if exists expense_categories_select on public.expense_categories;
create policy expense_categories_select on public.expense_categories
  for select to authenticated
  using ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

drop policy if exists expense_categories_insert on public.expense_categories;
create policy expense_categories_insert on public.expense_categories
  for insert to authenticated
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

drop policy if exists expense_categories_update on public.expense_categories;
create policy expense_categories_update on public.expense_categories
  for update to authenticated
  using ((select private.is_any_role(array['admin', 'principal']::text[])))
  with check ((select private.is_any_role(array['admin', 'principal']::text[])));

-- expenses: accountant drafts, admin/principal approves. A draft is editable by
-- its author or admin/accountant; approval is admin/principal only.
drop policy if exists expenses_select on public.expenses;
create policy expenses_select on public.expenses
  for select to authenticated
  using ((select private.is_any_role(array['admin', 'accountant', 'principal']::text[])));

drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses
  for insert to authenticated
  with check (
    (select private.is_any_role(array['admin', 'accountant']::text[]))
    and created_by = (select private.current_person_id())
    and status in ('draft', 'pending_approval')
  );

drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses
  for update to authenticated
  using (
    (
      status in ('draft', 'pending_approval')
      and (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
    )
    or (select private.is_admin_or_principal())
  )
  with check (
    (select private.is_any_role(array['admin', 'accountant', 'principal']::text[]))
  );

commit;
