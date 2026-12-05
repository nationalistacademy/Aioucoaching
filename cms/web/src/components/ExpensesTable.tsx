import { createClient } from "@/lib/supabase/server";

export default async function ExpensesTable() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .select("id, voucher_no, status, amount, expense_date, description")
    .order("expense_date", { ascending: false })
    .limit(50);
  if (error) return <p className="text-sm text-red-600">{error.message}</p>;
  return (
    <div className="cms-table-wrap">
      <table className="cms-table">
        <thead>
          <tr>
            <th scope="col">Voucher</th>
            <th scope="col">Status</th>
            <th scope="col">Amount</th>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((e: { id: string; voucher_no: string | null; status: string; amount: number | string; expense_date: string | null; description: string | null }) => (
            <tr key={e.id}>
              <td data-label="Voucher">{e.voucher_no ?? "—"}</td>
              <td data-label="Status">
                <span className="status-pill" data-status={String(e.status).toLowerCase()}>
                  {e.status}
                </span>
              </td>
              <td data-label="Amount">{e.amount}</td>
              <td data-label="Date">{e.expense_date ?? "—"}</td>
              <td data-label="Description">{e.description ?? "—"}</td>
            </tr>
          ))}
          {(data ?? []).length === 0 && (
            <tr>
              <td colSpan={5} className="cms-empty">
                No expenses yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
