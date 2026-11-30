import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(
  (Deno.env.get("CMS_LMS_ALLOWED_ORIGINS") ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean),
);

const corsHeadersFor = (origin: string | null) => ({
  ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersFor(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const hashCode = async (code: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code.trim().toUpperCase()));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};
const bearer = (req: Request) => {
  const value = req.headers.get("authorization") ?? "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
};
const normalizeContext = (value: any) => {
  if (Array.isArray(value)) return value[0] ?? null;
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return null; }
  }
  return value;
};

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) return new Response("Forbidden origin.", { status: 403 });
    return new Response("ok", { headers: corsHeadersFor(origin) });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Forbidden origin." }, 403, origin);

  try {
    const body = await req.json();
    const action = String(body?.action ?? "");
    const token = bearer(req);
    if (!token) return json({ error: "Sign-in required." }, 401, origin);

    const cmsUrl = Deno.env.get("SUPABASE_URL");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const cmsSecret = secretKeys.default;
    const cmsAnon = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const lmsUrl = Deno.env.get("LMS_SUPABASE_URL");
    const lmsAnon = Deno.env.get("LMS_SUPABASE_PUBLISHABLE_KEY");
    const lmsSecretKeys = JSON.parse(Deno.env.get("LMS_SUPABASE_SECRET_KEYS") ?? "{}");
    const lmsSecret = lmsSecretKeys.default;
    if (!cmsUrl || !cmsSecret || !cmsAnon || !lmsUrl || !lmsAnon || !lmsSecret) {
      return json({ error: "Identity-link service configuration is incomplete." }, 500, origin);
    }

    const cmsAdmin = createClient(cmsUrl, cmsSecret, { auth: { autoRefreshToken: false, persistSession: false } });

    if (action === "issue") {
      const { data: authData, error: authError } = await cmsAdmin.auth.getUser(token);
      const cmsUser = authData.user;
      if (authError || !cmsUser?.email || !cmsUser.email_confirmed_at) {
        return json({ error: "Verified CMS staff account required." }, 403, origin);
      }
      const cmsUserClient = createClient(cmsUrl, cmsAnon, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data: rawContext, error: contextError } = await cmsUserClient.rpc("get_my_access_context");
      const context = normalizeContext(rawContext);
      const roles = Array.isArray(context?.roles) ? context.roles : [];
      if (contextError || (context?.is_super_admin !== true && !roles.includes("receptionist"))) {
        return json({ error: "Student registration-code issuance requires Super Admin or receptionist access." }, 403, origin);
      }

      const personId = String(body?.person_id ?? "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(personId)) {
        return json({ error: "Student record is invalid." }, 400, origin);
      }
      const { data: person, error: personError } = await cmsAdmin
        .from("people").select("id,person_type,status,email").eq("id", personId).maybeSingle();
      if (personError || !person || person.person_type !== "student" || person.status !== "active" || !person.email) {
        return json({ error: "Active student profile with a registered email is required." }, 400, origin);
      }
      const { data: enrollment, error: enrollmentError } = await cmsAdmin
        .from("enrollments").select("roll_no,status").eq("student_person_id", personId)
        .eq("status", "active").order("enrolled_on", { ascending: false }).limit(1).maybeSingle();
      if (enrollmentError || !enrollment?.roll_no) {
        return json({ error: "An active CMS enrollment with a roll number is required." }, 400, origin);
      }

      const bytes = crypto.getRandomValues(new Uint8Array(24));
      const code = "AIOU-LINK-" + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await cmsAdmin.schema("private").rpc("issue_student_identity_link_code", {
        p_person_id: personId,
        p_code_hash: await hashCode(code),
        p_created_by: cmsUser.id,
        p_expires_at: expiresAt,
      });
      if (error || !data?.length) {
        return json({ error: error?.message ?? "Could not issue a student link code." }, 400, origin);
      }
      return json({ code, expires_at: data[0].expires_at }, 200, origin);
    }

    if (action === "redeem" || action === "status" || action === "dashboard") {
      const lmsAuthClient = createClient(lmsUrl, lmsAnon, { auth: { autoRefreshToken: false, persistSession: false } });
      const lmsAdmin = createClient(lmsUrl, lmsSecret, { auth: { autoRefreshToken: false, persistSession: false } });
      const { data: authData, error: authError } = await lmsAuthClient.auth.getUser(token);
      const lmsUser = authData.user;
      if (authError || !lmsUser?.email || !lmsUser.email_confirmed_at) {
        return json({ error: "Verified LMS student account required." }, 403, origin);
      }
      const { data: lmsStudent, error: studentError } = await lmsAdmin
        .from("students").select("id,roll_no,auth_user_id")
        .eq("auth_user_id", lmsUser.id).maybeSingle();
      if (studentError || !lmsStudent || !lmsStudent.roll_no || lmsStudent.auth_user_id !== lmsUser.id) {
        return json({ error: "An already-linked LMS student record is required first." }, 403, origin);
      }

      if (action === "status") {
        const { data: link, error } = await cmsAdmin.schema("private").from("student_identity_links")
          .select("id").eq("lms_user_id", lmsUser.id).maybeSingle();
        if (error) return json({ error: "Could not verify linked student status." }, 500, origin);
        return json({ linked: Boolean(link?.id) }, 200, origin);
      }

      if (action === "dashboard") {
        const { data: link, error: linkError } = await cmsAdmin.schema("private")
          .from("student_identity_links")
          .select("cms_person_id,lms_student_id")
          .eq("lms_user_id", lmsUser.id)
          .eq("lms_student_id", lmsStudent.id)
          .maybeSingle();
        if (linkError) return json({ error: "Could not verify linked student identity." }, 500, origin);
        if (!link) return json({ linked: false }, 200, origin);

        const personQuery = await cmsAdmin.from("people")
          .select("id,full_name,father_name,gender,date_of_birth,phone,email,postal_address,photo_path,status")
          .eq("id", link.cms_person_id)
          .eq("person_type", "student")
          .eq("status", "active")
          .maybeSingle();
        if (personQuery.error || !personQuery.data) {
          return json({ error: "The linked CMS student profile is unavailable or inactive." }, 403, origin);
        }

        const [enrollmentQuery, transcriptQuery, notificationQuery] = await Promise.all([
          cmsAdmin.from("enrollments")
            .select("id,roll_no,enrolled_on,status,ended_on,academic_sessions(name,starts_on,ends_on),classes(name,level,programme_code),sections(name),academic_batches(name,starts_on,ends_on,status)")
            .eq("student_person_id", link.cms_person_id)
            .order("enrolled_on", { ascending: false })
            .limit(100),
          cmsAdmin.from("aiou_academic_records")
            .select("id,semester,course_code,course_title,credit_hours,marks,grade,grade_points,created_at")
            .eq("person_id", link.cms_person_id)
            .order("created_at", { ascending: false })
            .limit(200),
          cmsAdmin.from("notifications")
            .select("id,title,message,category,severity,action_page,entity_type,entity_id,read_at,expires_at,created_at")
            .eq("recipient_person_id", link.cms_person_id)
            .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
            .order("created_at", { ascending: false })
            .limit(100),
        ]);
        if (enrollmentQuery.error || transcriptQuery.error || notificationQuery.error) {
          return json({ error: "CMS student data could not be loaded securely." }, 500, origin);
        }

        const enrollmentIds = (enrollmentQuery.data ?? []).map((row: any) => row.id);
        let courseEnrollments: any[] = [];
        let approvedMarks: any[] = [];
        if (enrollmentIds.length) {
          const [courseQuery, marksQuery] = await Promise.all([
            cmsAdmin.from("course_enrollments")
              .select("id,enrollment_id,status,class_subjects(id,weekly_periods,credit_hours,subjects(code,name),timetable_slots(id,day_of_week,period_no,starts_at,ends_at,room,is_active))")
              .in("enrollment_id", enrollmentIds)
              .order("enrolled_at", { ascending: false })
              .limit(300),
            cmsAdmin.from("course_assessment_marks")
              .select("id,enrollment_id,assignment_id,exam_id,marks_obtained,feedback,graded_at,approval_status,approved_at,course_assignments(title,max_points),course_exams(title,exam_type,max_marks)")
              .in("enrollment_id", enrollmentIds)
              .eq("approval_status", "approved")
              .order("approved_at", { ascending: false })
              .limit(300),
          ]);
          if (courseQuery.error || marksQuery.error) {
            return json({ error: "CMS timetable or approved academic marks could not be loaded." }, 500, origin);
          }
          courseEnrollments = courseQuery.data ?? [];
          approvedMarks = marksQuery.data ?? [];
        }

        const timetable = courseEnrollments
          .filter((row: any) => row.status === "active")
          .flatMap((row: any) => {
            const subject = Array.isArray(row.class_subjects) ? row.class_subjects[0] : row.class_subjects;
            if (!subject) return [];
            const course = Array.isArray(subject.subjects) ? subject.subjects[0] : subject.subjects;
            const slots = Array.isArray(subject.timetable_slots) ? subject.timetable_slots : [];
            return slots.filter((slot: any) => slot.is_active).map((slot: any) => ({
              course_code: course?.code ?? "",
              course_title: course?.name ?? "",
              day_of_week: slot.day_of_week,
              period_no: slot.period_no,
              starts_at: slot.starts_at,
              ends_at: slot.ends_at,
              room: slot.room,
              weekly_periods: subject.weekly_periods,
            }));
          })
          .sort((a: any, b: any) => (a.day_of_week - b.day_of_week) || String(a.starts_at).localeCompare(String(b.starts_at)));

        return json({
          linked: true,
          source: "AIOU Coaching CMS",
          profile: personQuery.data,
          enrollments: enrollmentQuery.data ?? [],
          timetable,
          academic_history: [
            ...(transcriptQuery.data ?? []).map((row: any) => ({ ...row, record_type: "AIOU transcript" })),
            ...approvedMarks.map((row: any) => ({
              id: row.id,
              semester: null,
              course_code: "",
              course_title: row.course_assignments?.title ?? row.course_exams?.title ?? "Course assessment",
              credit_hours: null,
              marks: row.marks_obtained,
              total_marks: row.course_assignments?.max_points ?? row.course_exams?.max_marks ?? null,
              grade: null,
              grade_points: null,
              created_at: row.approved_at ?? row.graded_at,
              feedback: row.feedback,
              record_type: "Approved CMS assessment",
            })),
          ],
          notifications: notificationQuery.data ?? [],
          fetched_at: new Date().toISOString(),
        }, 200, origin);
      }

      const code = String(body?.code ?? "").trim().toUpperCase();
      if (!/^AIOU-LINK-[A-F0-9]{48}$/.test(code)) return json({ error: "CMS link code format is invalid." }, 400, origin);
      const { data, error } = await cmsAdmin.schema("private").rpc("redeem_student_identity_link_code", {
        p_code_hash: await hashCode(code),
        p_lms_user_id: lmsUser.id,
        p_lms_student_id: lmsStudent.id,
        p_email: lmsUser.email,
        p_roll_no: lmsStudent.roll_no,
      });
      if (error || data !== true) {
        return json({ error: error?.message ?? "CMS student identity could not be linked." }, 400, origin);
      }
      return json({ linked: true }, 200, origin);
    }

    return json({ error: "Unknown identity-link action." }, 400, origin);
  } catch (_error) {
    return json({ error: "Identity-link request could not be processed." }, 400, origin);
  }
});
