export const ROLES = [
  "admin",
  "principal",
  "vice_principal",
  "teacher",
  "accountant",
  "student",
  "parent",
  "staff",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_META: Record<string, { label: string; color: string; home: string }> = {
  admin: { label: "Admin", color: "bg-slate-800", home: "/portal/admin" },
  principal: { label: "Principal", color: "bg-indigo-700", home: "/portal/principal" },
  vice_principal: { label: "Vice Principal", color: "bg-indigo-600", home: "/portal/principal" },
  teacher: { label: "Teacher", color: "bg-emerald-600", home: "/portal/teacher" },
  accountant: { label: "Accountant", color: "bg-amber-600", home: "/portal/accountant" },
  student: { label: "Student", color: "bg-sky-600", home: "/portal/student" },
  parent: { label: "Parent", color: "bg-rose-600", home: "/portal/parent" },
  staff: { label: "Staff", color: "bg-gray-600", home: "/portal/staff" },
};

export function primaryRole(roles: string[]): string {
  const priority = ["admin", "principal", "vice_principal", "accountant", "teacher", "parent", "student", "staff"];
  for (const r of priority) if (roles.includes(r)) return r;
  return roles[0] ?? "student";
}
