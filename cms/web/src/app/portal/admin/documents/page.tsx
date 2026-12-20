import PageHeader from "@/components/PageHeader";
import DocumentsTable from "@/components/DocumentsTable";

export default function Page() {
  return (
    <div className="cms-page">
      <PageHeader
        eyebrow="Resources"
        title="Documents"
        description="Course notes, syllabi, past papers, forms and policies."
      />
      <DocumentsTable />
    </div>
  );
}
