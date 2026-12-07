import PortalHome from "@/components/PortalHome";

export default async function StaffDashboard() {
  return (
    <PortalHome
      title="Staff dashboard"
      subtitle="Office"
      stats={[{ label: "Status", value: "Active" }]}
    />
  );
}
