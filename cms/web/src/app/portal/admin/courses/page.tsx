import PageHeader from "@/components/PageHeader";
import CoursesTable from "@/components/CoursesTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Courses"
        title="Courses"
        description="Course offerings, sections, sessions and tutor assignments."
      />
      <CoursesTable />
    </div>
  );
}
