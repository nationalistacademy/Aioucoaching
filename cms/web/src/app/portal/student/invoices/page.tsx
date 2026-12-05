import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";
import InvoicesTable from "@/components/InvoicesTable";

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("person_id").eq("id", user!.id).maybeSingle();
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="My records"
        title="My invoices"
        description="Invoices issued to your student record, with status, total and due date."
      />
      <InvoicesTable filterStudentId={profile?.person_id ?? undefined} />
    </div>
  );
}
