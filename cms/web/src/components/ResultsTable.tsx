import { createClient } from "@/lib/supabase/server";

type Row = {
  enrollment_id: string;
  semester_name: string | null;
  marks_obtained: number | string | null;
  max_marks: number | string | null;
  percentage: number | string | null;
  grade_letter: string | null;
  grade_point: number | string | null;
  credit_hours: number | string | null;
  assessments_total: number | null;
  assessments_graded: number | null;
  result_status: string | null;
};

export default async function ResultsTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_course_results")
    .select("enrollment_id, semester_name, marks_obtained, max_marks, percentage, grade_letter, grade_point, credit_hours, assessments_total, assessments_graded, result_status")
    .limit(50);
  if (error) {
    return (
      <p className="cms-empty">
        Results view is unavailable: {error.message}. Coaching results are calculated from approved or locked
        marks and are separate from the official AIOU transcript.
      </p>
    );
  }
  const rows = (data ?? []) as unknown as Row[];
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Enrollment</th>
            <th scope="col">Semester</th>
            <th scope="col">Marks</th>
            <th scope="col">Percentage</th>
            <th scope="col">Grade</th>
            <th scope="col">Grade point</th>
            <th scope="col">Credits</th>
            <th scope="col">Result status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.enrollment_id}>
              <td data-label="Enrollment">{r.enrollment_id.slice(0, 8)}…</td>
              <td data-label="Semester">{r.semester_name ?? "—"}</td>
              <td data-label="Marks">
                {r.marks_obtained != null ? Number(r.marks_obtained).toFixed(2) : "—"} /{" "}
                {r.max_marks != null ? Number(r.max_marks).toFixed(2) : "—"}
              </td>
              <td data-label="Percentage">{r.percentage != null ? `${Number(r.percentage).toFixed(2)}%` : "—"}</td>
              <td data-label="Grade">{r.grade_letter ?? "—"}</td>
              <td data-label="Grade point">{r.grade_point ?? "—"}</td>
              <td data-label="Credits">{r.credit_hours ?? "—"}</td>
              <td data-label="Result status">
                <span className="status-pill" data-status={String(r.result_status ?? "").toLowerCase()}>
                  {r.result_status === "final" ? "Final" : r.result_status === "provisional" ? "Provisional" : "Not started"}
                </span>
                <div style={{ fontSize: 12, opacity: 0.7 }}>
                  {r.assessments_graded ?? 0}/{r.assessments_total ?? 0} assessments
                </div>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="cms-empty">
                No coaching results yet. A final grade appears after all required marks are approved or locked.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
