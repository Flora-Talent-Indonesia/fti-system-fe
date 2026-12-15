import { PortalAccessGate } from "@/components/PortalAccessGate";
import { clearActivePortal, getActivePortal } from "@/lib/portal-session";

export default function DokumenLayout({ children }: { children: React.ReactNode }) {
  if (typeof window !== "undefined" && getActivePortal() === "fti") {
    clearActivePortal();
  }

  return <PortalAccessGate access="dokumen">{children}</PortalAccessGate>;
}
