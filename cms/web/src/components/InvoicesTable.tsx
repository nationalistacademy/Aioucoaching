import { createClient } from "@/lib/supabase/server";

export default async function InvoicesTable({ filterStudentId }: { filterStudentId?: string }) {
  const supabase = await createClient();
  let q = supabase
    .from("student_invoices")
    .select("id, invoice_no, status, total_amount, due_date, issue_date, student_person_id")
    .order("created_at", { ascending: false })
    .limit(50);
  if (filterStudentId) q = q.eq("student_person_id", filterStudentId);

  const { data, error } = await q;
  if (error) return <p className="text-sm text-red-600">{error.message}</p>;

  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Invoice</th>
            <th scope="col">Status</th>
            <th scope="col">Total</th>
            <th scope="col">Due</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((inv: { id: string; invoice_no: string | null; status: string; total_amount: number | string; due_date: string | null }) => (
            <tr key={inv.id}>
              <td data-label="Invoice">{inv.invoice_no ?? "—"}</td>
              <td data-label="Status">
                <span className="status-pill" data-status={String(inv.status).toLowerCase()}>
                  {inv.status}
                </span>
              </td>
              <td data-label="Total">{inv.total_amount}</td>
              <td data-label="Due">{inv.due_date ?? "—"}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && (
            <tr>
              <td colSpan={4} className="cms-empty">
                No invoices yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
