import PageHeader from "@/components/PageHeader";
import PaymentsTable from "@/components/PaymentsTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Fees"
        title="Payments"
        description="Receipts recorded against student invoices."
      />
      <PaymentsTable />
    </div>
  );
}
