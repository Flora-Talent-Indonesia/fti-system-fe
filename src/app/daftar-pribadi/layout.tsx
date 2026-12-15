"use client";

import { PortalAccessGate } from "@/components/PortalAccessGate";

export default function DaftarPribadiLayout({ children }: { children: React.ReactNode }) {
  return <PortalAccessGate access="siswa">{children}</PortalAccessGate>;
}
