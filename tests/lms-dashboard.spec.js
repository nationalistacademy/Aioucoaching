const { test, expect } = require('@playwright/test');

test('student dashboard reads the existing AIOU academic schema', async ({ page }) => {
  const data = {
    profiles: { role: 'student', student_id: 'AIOU-ROLL-001', full_name: 'Test Student' },
    academic_records: [{
      id: 'record-1',
      semester_id: 'semester-1',
      course_code: '8425',
      course_title: 'Educational Psychology',
      credit_hours: 3,
      marks_obtained: 78,
      total_marks: 100,
      grade: 'B',
      grade_points: 3,
      created_at: '2026-11-29T10:00:00.000Z'
    }],
    semesters: [{
      id: 'semester-1',
      semester_label: 'Autumn 2026',
      programme: 'BS Education',
      start_date: '2026-09-01',
      end_date: '2027-01-31'
    }],
    study_plans: [{
      id: 'plan-1',
      title: 'Prepare assignment 1',
      details: { description: 'Review units 1–3' },
      due_at: '2026-12-05T12:00:00.000Z',
      completed: false,
      created_at: '2026-11-28T10:00:00.000Z'
    }],
    assignment_submissions: [{
      id: 'submission-1',
      course_code: '8425',
      assignment_title: 'Assignment 1',
      status: 'submitted',
      submitted_at: '2026-11-29T11:00:00.000Z',
      feedback: 'Under review',
      created_at: '2026-11-29T11:00:00.000Z'
    }],
    attendance_logs: [
      { id: 'att-1', course_code: '8425', activity_date: '2026-11-29', activity_type: 'study', minutes: 30, notes: 'Unit 1' },
      { id: 'att-2', course_code: '8425', activity_date: '2026-11-30', activity_type: 'workshop', minutes: 90, notes: 'Workshop review' }
    ],
    cms_import_jobs: [{
      id: 'import-1',
      source_file_name: 'result-card.pdf',
      status: 'applied',
      warnings: [],
      created_at: '2026-11-27T09:00:00.000Z',
      approved_at: '2026-11-27T09:30:00.000Z',
      applied_at: '2026-11-27T09:35:00.000Z',
      error_message: null
    }],
    courses: [{
      id: 8425,
      course_code: '8425',
      course_title: 'Educational Psychology',
      programme: 'BS Education',
      level: 'Bachelor',
      credit_hours: 3
    }]
  };

  const mockScript = `(() => {
    const data = ${JSON.stringify(data)};
    const user = { id: 'student-user-id', email: 'student@example.test', email_confirmed_at: '2026-11-30T10:00:00.000Z', user_metadata: { full_name: 'Test Student' } };
    const from = table => ({
      select() {
        const query = {
          eq() { return query; },
          order() { return query; },
          limit() { return Promise.resolve({ data: data[table] || [], error: table in data ? null : { message: 'Unexpected table: ' + table } }); },
          maybeSingle() { return Promise.resolve({ data: data[table] || null, error: null }); },
          then(resolve, reject) { return Promise.resolve({ data: data[table] || [], error: table in data ? null : { message: 'Unexpected table: ' + table } }).then(resolve, reject); }
        };
        return query;
      }
    });
    window.supabase = {
      createClient() {
        return {
          auth: {
            getUser: async () => ({ data: { user }, error: null }),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
            signOut: async () => ({ error: null })
          },
          from
        };
      }
    };
  })();`;

  await page.route('**/supabase-js@2', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: mockScript
  }));
  await page.route('**/lms/supabase-config.js', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: "window.AIOU_SUPABASE_URL='https://example.supabase.co';window.AIOU_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';"
  }));

  await page.goto('/lms/dashboard.html');
  await expect(page.getByText('AIOU Student ID: AIOU-ROLL-001')).toBeVisible();
  await expect(page.getByText('Educational Psychology').first()).toBeVisible();
  await expect(page.getByText('Prepare assignment 1')).toBeVisible();
  await expect(page.getByText('Assignment 1', { exact: true })).toBeVisible();
  await expect(page.getByText('result-card.pdf')).toBeVisible();
  await expect(page.locator('#courseCount')).toHaveText('1');
  await expect(page.locator('#lessonCount')).toHaveText('1');
  await expect(page.locator('#progressCount')).toHaveText('2.0h');
});
