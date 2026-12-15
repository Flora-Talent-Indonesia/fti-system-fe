import { PortalAccessGate } from "@/components/PortalAccessGate";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return <PortalAccessGate access="finance">{children}</PortalAccessGate>;
}
