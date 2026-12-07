import { createClient } from "@/lib/supabase/server";

export default async function PaymentsTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select("id, receipt_no, status, amount, payment_method, paid_at, student_person_id")
    .order("paid_at", { ascending: false })
    .limit(50);
  if (error) return <p className="text-sm text-red-600">{error.message}</p>;
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Receipt</th>
            <th scope="col">Status</th>
            <th scope="col">Amount</th>
            <th scope="col">Method</th>
            <th scope="col">Paid at</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((p: { id: string; receipt_no: string | null; status: string; amount: number | string; payment_method: string | null; paid_at: string | null }) => (
            <tr key={p.id}>
              <td data-label="Receipt">{p.receipt_no ?? "—"}</td>
              <td data-label="Status">
                <span className="status-pill" data-status={String(p.status).toLowerCase()}>
                  {p.status}
                </span>
              </td>
              <td data-label="Amount">{p.amount}</td>
              <td data-label="Method">{p.payment_method ?? "—"}</td>
              <td data-label="Paid at">{p.paid_at ? new Date(p.paid_at).toLocaleDateString() : "—"}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && (
            <tr>
              <td colSpan={5} className="cms-empty">
                No payments yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
