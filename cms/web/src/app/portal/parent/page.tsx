import PortalHome from "@/components/PortalHome";

export default async function ParentDashboard() {
  return (
    <PortalHome
      title="Parent dashboard"
      subtitle="Your children's records"
      stats={[{ label: "Linked children", value: "—" }]}
    />
  );
}
