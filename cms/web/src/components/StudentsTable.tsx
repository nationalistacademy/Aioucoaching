import { createClient } from "@/lib/supabase/server";

export default async function StudentsTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_profiles")
    .select("person_id, roll_number, current_class_id, current_section_id")
    .limit(50);
  if (error) return <p className="text-sm text-red-600">{error.message}</p>;
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Roll no.</th>
            <th scope="col">Person ID</th>
            <th scope="col">Class</th>
            <th scope="col">Section</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((s: { person_id: string; roll_number: string | null; current_class_id: string | null; current_section_id: string | null }) => (
            <tr key={s.person_id}>
              <td data-label="Roll no.">{s.roll_number ?? "—"}</td>
              <td data-label="Person ID">{s.person_id}</td>
              <td data-label="Class">{s.current_class_id ?? "—"}</td>
              <td data-label="Section">{s.current_section_id ?? "—"}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && (
            <tr>
              <td colSpan={4} className="cms-empty">
                No students yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
