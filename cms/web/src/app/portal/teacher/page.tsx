import { createClient } from "@/lib/supabase/server";
import PortalHome from "@/components/PortalHome";

export default async function TeacherDashboard() {
  const supabase = await createClient();
  const { count } = await supabase.from("enrollments").select("id", { count: "exact", head: true });
  return (
    <PortalHome
      title="Teacher dashboard"
      subtitle="Classes & attendance"
      stats={[{ label: "Enrollments", value: count ?? 0 }]}
    />
  );
}
