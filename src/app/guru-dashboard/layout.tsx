import { PortalAccessGate } from "@/components/PortalAccessGate";

export default function GuruDashboardLayout({ children }: { children: React.ReactNode }) {
  return <PortalAccessGate access="guru">{children}</PortalAccessGate>;
}
