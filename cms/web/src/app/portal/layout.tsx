import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { primaryRole, ROLE_META } from "@/lib/roles";
import PortalShell, { type PortalNavItem } from "@/components/PortalShell";

const NAV: Record<string, PortalNavItem[]> = {
  admin: [
    { href: "/portal/admin", label: "Dashboard", icon: "grid" },
    { href: "/portal/admin/students", label: "Students", icon: "users" },
    { href: "/portal/admin/tutors", label: "Tutors", icon: "users" },
    { href: "/portal/admin/courses", label: "Courses", icon: "file" },
    { href: "/portal/admin/results", label: "Results", icon: "check" },
    { href: "/portal/admin/documents", label: "Documents", icon: "file" },
    { href: "/portal/admin/invoices", label: "Invoices", icon: "file" },
    { href: "/portal/admin/payments", label: "Payments", icon: "wallet" },
    { href: "/portal/admin/expenses", label: "Expenses", icon: "chart" },
  ],
  principal: [
    { href: "/portal/principal", label: "Dashboard", icon: "grid" },
    { href: "/portal/principal/students", label: "Students", icon: "users" },
    { href: "/portal/principal/tutors", label: "Tutors", icon: "users" },
    { href: "/portal/principal/courses", label: "Courses", icon: "file" },
    { href: "/portal/principal/results", label: "Results", icon: "check" },
    { href: "/portal/principal/documents", label: "Documents", icon: "file" },
    { href: "/portal/principal/invoices", label: "Invoices", icon: "file" },
    { href: "/portal/principal/expenses", label: "Expenses", icon: "chart" },
  ],
  accountant: [
    { href: "/portal/accountant", label: "Dashboard", icon: "grid" },
    { href: "/portal/accountant/invoices", label: "Invoices", icon: "file" },
    { href: "/portal/accountant/payments", label: "Payments", icon: "wallet" },
    { href: "/portal/accountant/expenses", label: "Expenses", icon: "chart" },
  ],
  teacher: [{ href: "/portal/teacher", label: "Dashboard", icon: "grid" }],
  student: [
    { href: "/portal/student", label: "Dashboard", icon: "grid" },
    { href: "/portal/student/invoices", label: "My Invoices", icon: "file" },
  ],
  parent: [{ href: "/portal/parent", label: "Dashboard", icon: "grid" }],
  staff: [{ href: "/portal/staff", label: "Dashboard", icon: "grid" }],
};

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("person_id, full_name")
    .eq("id", user.id)
    .maybeSingle();

  let roles: string[] = [];
  if (profile?.person_id) {
    const { data } = await supabase
      .from("person_roles")
      .select("role")
      .eq("person_id", profile.person_id)
      .is("revoked_at", null);
    roles = (data ?? []).map((r: { role: string }) => r.role);
  }

  const role = primaryRole(roles);
  const meta = ROLE_META[role] ?? ROLE_META.student;
  // Vice principals share the principal portal and its navigation.
  const nav = (role === "vice_principal" ? NAV.principal : NAV[role]) ?? NAV.student;
  const userName = profile?.full_name?.trim() || user.email?.split("@")[0] || "Portal user";

  return (
    <PortalShell
      nav={nav}
      roleLabel={meta.label}
      userName={userName}
      userEmail={user.email ?? "No email on account"}
    >
      {children}
    </PortalShell>
  );
}
