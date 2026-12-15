import { PortalAccessGate } from "@/components/PortalAccessGate";

export default function AccountManagementLayout({ children }: { children: React.ReactNode }) {
  return <PortalAccessGate access="superadmin">{children}</PortalAccessGate>;
}
