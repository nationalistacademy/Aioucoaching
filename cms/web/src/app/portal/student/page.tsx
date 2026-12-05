import { createClient } from "@/lib/supabase/server";
import PortalHome from "@/components/PortalHome";

export default async function StudentDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("person_id").eq("id", user!.id).maybeSingle();
  const personId = profile?.person_id;
  const { count } = personId
    ? await supabase.from("student_invoices").select("id", { count: "exact", head: true }).eq("student_person_id", personId)
    : { count: 0 };
  return (
    <PortalHome
      title="Student dashboard"
      subtitle="Your fees & records"
      stats={[{ label: "My invoices", value: count ?? 0 }]}
    />
  );
}
