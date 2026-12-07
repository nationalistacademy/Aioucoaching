import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { primaryRole } from "@/lib/roles";

export default async function PortalIndex() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("person_id")
    .eq("id", user.id)
    .maybeSingle();

  const personId = profile?.person_id as string | undefined;
  let roles: string[] = [];
  if (personId) {
    const { data } = await supabase
      .from("person_roles")
      .select("role")
      .eq("person_id", personId)
      .is("revoked_at", null);
    roles = (data ?? []).map((r: { role: string }) => r.role);
  }

  redirect(ROLE_HOME[primaryRole(roles)] ?? "/portal/student");
}

const ROLE_HOME: Record<string, string> = {
  admin: "/portal/admin",
  principal: "/portal/principal",
  vice_principal: "/portal/principal",
  accountant: "/portal/accountant",
  teacher: "/portal/teacher",
  parent: "/portal/parent",
  student: "/portal/student",
  staff: "/portal/staff",
};
