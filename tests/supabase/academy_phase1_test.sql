begin;
select no_plan();

select has_table('public','academy_offerings','academy offerings table exists');
select has_table('public','academy_enrollment_requests','academy enrollment requests table exists');
select ok((select relrowsecurity from pg_class where oid='public.academy_offerings'::regclass),'RLS enabled on offerings');
select ok((select relrowsecurity from pg_class where oid='public.academy_enrollment_requests'::regclass),'RLS enabled on enrollment requests');

select ok(has_table_privilege('anon','public.academy_offerings','SELECT'),'anonymous users can read published catalogue rows');
select ok(not has_table_privilege('anon','public.academy_offerings','INSERT'),'anonymous users cannot create offerings');
select ok(not has_table_privilege('authenticated','public.academy_enrollment_requests','DELETE'),'students cannot delete enrollment requests');
select ok(has_table_privilege('authenticated','public.academy_enrollment_requests','INSERT'),'authenticated users can submit enrollment requests');

insert into auth.users (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values
 ('00000000-0000-0000-0000-000000000001','authenticated','authenticated','academy-admin@example.test','',now(),'{"role":"admin"}','{}',now(),now()),
 ('00000000-0000-0000-0000-000000000002','authenticated','authenticated','student-a@example.test','',now(),'{}','{}',now(),now()),
 ('00000000-0000-0000-0000-000000000003','authenticated','authenticated','student-b@example.test','',now(),'{}','{}',now(),now());

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","app_metadata":{"role":"admin"}}',true);

insert into public.academy_offerings (slug,title,summary,category,delivery_mode,status)
values
 ('published-subject-batch','Published Subject Batch','A test subject coaching batch','subject_tutoring','live_group','published'),
 ('draft-research-workshop','Draft Research Workshop','A private draft research workshop','research_skills','live_group','draft');

select is((select count(*)::int from public.academy_offerings),2,'admin can see published and draft offerings');

reset role;
set local role anon;
select is((select count(*)::int from public.academy_offerings),1,'anonymous visitor sees published offerings only');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated","app_metadata":{}}',true);

select is((select count(*)::int from public.academy_offerings),1,'student sees published offerings only');

insert into public.academy_enrollment_requests (offering_id,student_id,student_message)
select id, auth.uid(), 'Please share the class schedule.'
from public.academy_offerings where slug='published-subject-batch';

select is((select count(*)::int from public.academy_enrollment_requests),1,'student can submit own pending request');

select throws_ok(
 $$insert into public.academy_enrollment_requests (offering_id,student_id)
   select id,auth.uid() from public.academy_offerings where slug='published-subject-batch'$$,
 '23505',
 null,
 'duplicate request for the same offering is rejected'
);

select is(
 (select status from public.academy_enrollment_requests limit 1),
 'pending'::text,
 'new request always starts pending'
);

update public.academy_enrollment_requests
set status='accepted'
where student_id = auth.uid();

select is(
 (select count(*)::int
  from public.academy_enrollment_requests
  where student_id = auth.uid() and status = 'accepted'),
 0,
 'student cannot approve own request'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000003","role":"authenticated","app_metadata":{}}',true);

select is((select count(*)::int from public.academy_enrollment_requests),0,'student B cannot read student A request');

select throws_ok(
 $$insert into public.academy_enrollment_requests (offering_id,student_id)
   select id,'00000000-0000-0000-0000-000000000002'
   from public.academy_offerings where slug='published-subject-batch'$$,
 '42501',
 null,
 'student B cannot submit a request as student A'
);

select throws_ok(
 $$insert into public.academy_enrollment_requests (offering_id,student_id,status)
   select id,auth.uid(),'accepted'
   from public.academy_offerings where slug='published-subject-batch'$$,
 '42501',
 null,
 'student cannot submit an already accepted request'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","app_metadata":{"role":"admin"}}',true);

update public.academy_enrollment_requests
set status='accepted',reviewed_by=auth.uid(),reviewed_at=now()
where student_id='00000000-0000-0000-0000-000000000002';

select is(
 (select status from public.academy_enrollment_requests where student_id='00000000-0000-0000-0000-000000000002'),
 'accepted'::text,
 'admin can accept a student request'
);
select is(
 (select reviewed_by from public.academy_enrollment_requests where student_id='00000000-0000-0000-0000-000000000002'),
 '00000000-0000-0000-0000-000000000001'::uuid,
 'admin review records the reviewer identity'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated","app_metadata":{}}',true);

select is(
 (select status from public.academy_enrollment_requests where student_id=auth.uid()),
 'accepted'::text,
 'student can see the admin-reviewed status of own request'
);

reset role;
select * from finish();
rollback;
