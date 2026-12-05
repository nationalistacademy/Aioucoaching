import { createClient } from "@/lib/supabase/server";
import PortalHome from "@/components/PortalHome";

export default async function AccountantDashboard() {
  const supabase = await createClient();
  const [invoices, payments, expenses] = await Promise.all([
    supabase.from("student_invoices").select("id", { count: "exact", head: true }),
    supabase.from("payments").select("id", { count: "exact", head: true }),
    supabase.from("expenses").select("id", { count: "exact", head: true }),
  ]);
  return (
    <PortalHome
      title="Accountant dashboard"
      subtitle="Fees & expenses"
      stats={[
        { label: "Invoices", value: invoices.count ?? 0 },
        { label: "Payments", value: payments.count ?? 0 },
        { label: "Expenses", value: expenses.count ?? 0 },
      ]}
    />
  );
}
