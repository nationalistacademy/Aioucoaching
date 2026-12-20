import PageHeader from "@/components/PageHeader";
import TutorsTable from "@/components/TutorsTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="People"
        title="Tutors"
        description="Tutor and staff records with active roles."
      />
      <TutorsTable />
    </div>
  );
}
