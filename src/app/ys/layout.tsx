import { PortalAccessGate } from "@/components/PortalAccessGate";

export default function YsLayout({ children }: { children: React.ReactNode }) {
  return <PortalAccessGate access="ys">{children}</PortalAccessGate>;
}
