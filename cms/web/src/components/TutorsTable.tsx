import { createClient } from "@/lib/supabase/server";

type Row = {
  person_id: string;
  employee_no: string | null;
  designation: string | null;
  department: string | null;
  employment_type: string | null;
  status: string | null;
  people: { full_name: string | null; email: string | null } | null;
  person_roles: { role: string; revoked_at: string | null }[] | null;
};

export default async function TutorsTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_profiles")
    .select("person_id, employee_no, designation, department, employment_type, status, people!inner(full_name, email), person_roles(role, revoked_at)")
    .order("joined_on", { ascending: false })
    .limit(50);
  if (error) return <p className="cms-empty">Tutors are unavailable: {error.message}</p>;
  const rows = (data ?? []) as unknown as Row[];
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Tutor</th>
            <th scope="col">Employee no.</th>
            <th scope="col">Designation</th>
            <th scope="col">Department</th>
            <th scope="col">Employment</th>
            <th scope="col">Roles</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const activeRoles = (t.person_roles ?? [])
              .filter((r) => !r.revoked_at)
              .map((r) => r.role.replaceAll("_", " "));
            return (
              <tr key={t.person_id}>
                <td data-label="Tutor">
                  {t.people?.full_name ?? "—"}
                  {t.people?.email ? <div style={{ fontSize: 12, opacity: 0.7 }}>{t.people.email}</div> : null}
                </td>
                <td data-label="Employee no.">{t.employee_no ?? "—"}</td>
                <td data-label="Designation">{t.designation ?? "—"}</td>
                <td data-label="Department">{t.department ?? "—"}</td>
                <td data-label="Employment">{(t.employment_type ?? "—").replaceAll("_", " ")}</td>
                <td data-label="Roles">{activeRoles.length ? activeRoles.join(", ") : "No role"}</td>
                <td data-label="Status">
                  <span className="status-pill" data-status={String(t.status ?? "").toLowerCase()}>
                    {t.status ?? "—"}
                  </span>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="cms-empty">
                No tutor records yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
