import PageHeader from "@/components/PageHeader";
import InvoicesTable from "@/components/InvoicesTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Fees"
        title="Invoices"
        description="College-wide invoice status and due dates for academic and financial review."
      />
      <InvoicesTable />
    </div>
  );
}
