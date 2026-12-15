"use client";

import { useEffect } from "react";
import { PortalAccessGate } from "@/components/PortalAccessGate";
import { setActivePortal } from "@/lib/portal-session";

export default function FtiLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    setActivePortal("fti");
  }, []);

  return <PortalAccessGate access="fti">{children}</PortalAccessGate>;
}
