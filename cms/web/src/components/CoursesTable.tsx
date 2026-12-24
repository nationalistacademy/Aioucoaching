import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  weekly_periods: number | null;
  is_active: boolean | null;
  teacher_person_id: string | null;
  subjects: { code: string | null; name: string | null } | null;
  sections: { name: string | null } | null;
  academic_sessions: { name: string | null } | null;
};

export default async function CoursesTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_subjects")
    .select("id, weekly_periods, is_active, teacher_person_id, subjects(code, name), sections(name), academic_sessions(name)")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return <p className="cms-empty">Courses are unavailable: {error.message}</p>;
  const rows = (data ?? []) as unknown as Row[];
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Course</th>
            <th scope="col">Section</th>
            <th scope="col">Session</th>
            <th scope="col">Tutor</th>
            <th scope="col">Weekly periods</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td data-label="Course">
                {c.subjects?.code ? `${c.subjects.code} · ` : ""}
                {c.subjects?.name ?? "—"}
              </td>
              <td data-label="Section">{c.sections?.name ?? "—"}</td>
              <td data-label="Session">{c.academic_sessions?.name ?? "—"}</td>
              <td data-label="Tutor">{c.teacher_person_id ? `${c.teacher_person_id.slice(0, 8)}…` : "Not assigned"}</td>
              <td data-label="Weekly periods">{c.weekly_periods ?? 0}</td>
              <td data-label="Status">
                <span className="status-pill" data-status={c.is_active ? "active" : "inactive"}>
                  {c.is_active ? "Active" : "Inactive"}
                </span>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="cms-empty">
                No course offerings yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
