import PageHeader from "@/components/PageHeader";
import InvoicesTable from "@/components/InvoicesTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Fees"
        title="Invoices"
        description="Invoices and due dates for fee follow-up."
      />
      <InvoicesTable />
    </div>
  );
}
