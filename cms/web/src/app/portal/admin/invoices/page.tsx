import PageHeader from "@/components/PageHeader";
import InvoicesTable from "@/components/InvoicesTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Fees"
        title="Invoices"
        description="Issued invoices, balances and due dates across the college."
      />
      <InvoicesTable />
    </div>
  );
}
