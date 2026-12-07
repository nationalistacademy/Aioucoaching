import { createClient } from "@/lib/supabase/server";
import PortalHome from "@/components/PortalHome";

export default async function PrincipalDashboard() {
  const supabase = await createClient();
  const [students, invoices, expenses] = await Promise.all([
    supabase.from("student_profiles").select("person_id", { count: "exact", head: true }),
    supabase.from("student_invoices").select("id", { count: "exact", head: true }),
    supabase.from("expenses").select("id", { count: "exact", head: true }),
  ]);
  return (
    <PortalHome
      title="Principal dashboard"
      subtitle="Academic & financial overview"
      stats={[
        { label: "Students", value: students.count ?? 0 },
        { label: "Invoices", value: invoices.count ?? 0 },
        { label: "Expenses", value: expenses.count ?? 0 },
      ]}
    />
  );
}
