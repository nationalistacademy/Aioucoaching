/**
 * AIOU Coaching LMS repository adapter.
 *
 * This module deliberately does not create a Supabase client, read environment
 * variables, or contain a project URL/key. The owning application must inject
 * its already-configured, publishable-key client after project ownership and
 * redirect settings have been verified. Database RLS remains authoritative.
 *
 * Admin/staff authoring is intentionally out of scope for this student adapter.
 */

function unwrap(result) {
  if (result?.error) throw result.error;
  return result?.data ?? null;
}

function requireId(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`${label} is required.`);
  }
  return value;
}

export function createLmsRepository(client) {
  if (!client || typeof client.from !== "function" || !client.auth || typeof client.rpc !== "function") {
    throw new TypeError("A configured Supabase-compatible LMS client must be injected.");
  }

  const auth = {
    async getCurrentUser() {
      const result = await client.auth.getUser();
      const data = unwrap(result);
      return data?.user ?? null;
    },
    async signIn(email, password) {
      return unwrap(await client.auth.signInWithPassword({ email, password }));
    },
    async signUp({ email, password, fullName, emailRedirectTo }) {
      return unwrap(await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo
        }
      }));
    },
    async requestPasswordReset(email, redirectTo) {
      return unwrap(await client.auth.resetPasswordForEmail(email, { redirectTo }));
    },
    async updatePassword(password) {
      return unwrap(await client.auth.updateUser({ password }));
    },
    async signOut() {
      return unwrap(await client.auth.signOut({ scope: "local" }));
    }
  };

  async function signedInStudentId() {
    const user = await auth.getCurrentUser();
    if (!user?.id) throw new Error("Sign in is required for student data.");
    return user.id;
  }

  const students = {
    async getDashboard() {
      const userId = await signedInStudentId();
      const [profile, semesters, academicRecords, studyPlans, publishedCourses, enrollments] = await Promise.all([
        client.from("profiles")
          .select("full_name,student_id,programme,role,password_changed_at")
          .eq("id", userId).maybeSingle(),
        client.from("semesters")
          .select("id,semester_label,programme,start_date,end_date")
          .eq("user_id", userId).order("created_at", { ascending: false }),
        client.from("academic_records")
          .select("id,semester_id,course_code,course_title,credit_hours,grade,grade_points")
          .eq("user_id", userId).order("created_at", { ascending: false }),
        client.from("study_plans")
          .select("id,title,due_at,completed")
          .eq("user_id", userId).order("created_at", { ascending: false }),
        client.from("courses")
          .select("id,course_code,course_title,programme,level,credit_hours")
          .eq("is_published", true).order("course_title", { ascending: true }).limit(12),
        client.from("enrollments")
          .select("course_id,courses(id,title,course_code)")
          .eq("student_id", userId)
      ]);
      return {
        profile: unwrap(profile),
        semesters: unwrap(semesters) || [],
        academicRecords: unwrap(academicRecords) || [],
        studyPlans: unwrap(studyPlans) || [],
        publishedCourses: unwrap(publishedCourses) || [],
        enrollments: unwrap(enrollments) || []
      };
    },

    async getCourse({ courseId }) {
      requireId(courseId, "courseId");
      const userId = await signedInStudentId();
      const course = await client.from("courses")
        .select("id,title,description")
        .eq("id", courseId).eq("published", true).single();
      const enrollment = await client.from("enrollments")
        .select("id")
        .eq("course_id", courseId)
        .eq("student_id", userId)
        .eq("status", "active")
        .maybeSingle();
      const [lessons, quizzes] = await Promise.all([
        client.from("lessons")
          .select("id,title,slug,sort_order")
          .eq("course_id", courseId).eq("published", true).order("sort_order"),
        client.from("quizzes")
          .select("id,title,description")
          .eq("course_id", courseId).eq("published", true).order("created_at")
      ]);
      return {
        course: unwrap(course),
        activeEnrollment: unwrap(enrollment),
        lessons: unwrap(lessons) || [],
        quizzes: unwrap(quizzes) || []
      };
    },

    async getLesson({ lessonId }) {
      requireId(lessonId, "lessonId");
      const userId = await signedInStudentId();
      const [lesson, progress] = await Promise.all([
        client.from("lessons")
          .select("id,title,content,video_url,course_id,courses(title)")
          .eq("id", lessonId).eq("published", true).single(),
        client.from("lesson_progress")
          .select("completed")
          .eq("student_id", userId).eq("lesson_id", lessonId).maybeSingle()
      ]);
      return { lesson: unwrap(lesson), progress: unwrap(progress) };
    },

    async setLessonCompleted({ lessonId, completed }) {
      requireId(lessonId, "lessonId");
      const userId = await signedInStudentId();
      if (typeof completed !== "boolean") throw new TypeError("completed must be a boolean.");
      return unwrap(await client.from("lesson_progress").upsert({
        student_id: userId,
        lesson_id: lessonId,
        completed,
        completed_at: completed ? new Date().toISOString() : null
      }, { onConflict: "student_id,lesson_id" }));
    },

    async getQuiz({ quizId }) {
      requireId(quizId, "quizId");
      await signedInStudentId();
      const quiz = await client.from("quizzes")
        .select("id,title,description,course_id")
        .eq("id", quizId).eq("published", true).single();
      const questions = await client.from("quiz_questions")
        .select("id,question,options,sort_order,points")
        .eq("quiz_id", quizId).order("sort_order");
      return { quiz: unwrap(quiz), questions: unwrap(questions) || [] };
    },

    async submitQuizAttempt({ quizId, answers }) {
      requireId(quizId, "quizId");
      await signedInStudentId();
      if (!Array.isArray(answers)) throw new TypeError("answers must be an array.");
      // The trusted RPC performs grading; the browser never reads answer keys.
      return unwrap(await client.rpc("submit_quiz_attempt", {
        p_quiz_id: quizId,
        p_answers: answers
      }));
    },

    async getQuizResult({ attemptId }) {
      requireId(attemptId, "attemptId");
      const userId = await signedInStudentId();
      return unwrap(await client.from("quiz_attempts")
        .select("id,score,quiz_id,quizzes(course_id)")
        .eq("id", attemptId).eq("student_id", userId).single());
    }
  };

  return Object.freeze({ auth: Object.freeze(auth), students: Object.freeze(students) });
}
