import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  title: string;
  category: string | null;
  course_code: string | null;
  programme: string | null;
  visibility: string | null;
  status: string | null;
  external_url: string | null;
  updated_at: string | null;
};

export default async function DocumentsTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, category, course_code, programme, visibility, status, external_url, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) {
    const pending = /does not exist|schema cache|relation/i.test(error.message);
    return (
      <p className="cms-empty">
        {pending
          ? "The documents table is not present yet. Migration cms/supabase/migrations/20261220000000_documents.sql is prepared and waits for owner approval before it is applied."
          : `Documents are unavailable: ${error.message}`}
      </p>
    );
  }
  const rows = (data ?? []) as unknown as Row[];
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col">Course / programme</th>
            <th scope="col">Visibility</th>
            <th scope="col">Status</th>
            <th scope="col">Link</th>
            <th scope="col">Updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.id}>
              <td data-label="Title">{d.title}</td>
              <td data-label="Category">{(d.category ?? "—").replaceAll("_", " ")}</td>
              <td data-label="Course / programme">{[d.course_code, d.programme].filter(Boolean).join(" · ") || "—"}</td>
              <td data-label="Visibility">{d.visibility ?? "—"}</td>
              <td data-label="Status">
                <span className="status-pill" data-status={String(d.status ?? "").toLowerCase()}>
                  {d.status ?? "—"}
                </span>
              </td>
              <td data-label="Link">
                {d.external_url ? (
                  <a href={d.external_url} target="_blank" rel="noopener noreferrer">
                    Open link
                  </a>
                ) : (
                  "Private storage"
                )}
              </td>
              <td data-label="Updated">{d.updated_at ? d.updated_at.slice(0, 10) : "—"}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="cms-empty">
                No documents yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
