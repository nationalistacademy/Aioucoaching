import PageHeader from "@/components/PageHeader";
import ExpensesTable from "@/components/ExpensesTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Finance"
        title="Expenses"
        description="College expense vouchers for financial oversight."
      />
      <ExpensesTable />
    </div>
  );
}
