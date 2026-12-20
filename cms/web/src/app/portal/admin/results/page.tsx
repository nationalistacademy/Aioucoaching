import PageHeader from "@/components/PageHeader";
import ResultsTable from "@/components/ResultsTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Academics"
        title="Results"
        description="Coaching results built from approved or locked marks. Separate from the official AIOU transcript."
      />
      <ResultsTable />
    </div>
  );
}
