"use client";

import { useEffect } from "react";
import { PortalAccessGate } from "@/components/PortalAccessGate";
import { setActivePortal } from "@/lib/portal-session";

export default function LpkMitraLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    setActivePortal("lpk");
  }, []);

  return <PortalAccessGate access="lpk">{children}</PortalAccessGate>;
}
