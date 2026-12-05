import PageHeader from "@/components/PageHeader";
import StudentsTable from "@/components/StudentsTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="People"
        title="Students"
        description="Student profiles, roll numbers and current class placement. Records shown here follow the signed-in user's access."
      />
      <StudentsTable />
    </div>
  );
}
