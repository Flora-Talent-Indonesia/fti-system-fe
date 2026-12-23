"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/PageLoading";
import { staffPortalUnlocked, type StaffPortal } from "@/lib/staff-gate";

export function StaffGate({ path, children }: { path: StaffPortal; children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    if (!staffPortalUnlocked(path)) {
      router.replace("/");
      return;
    }
    setReady(true);
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, [path, router]);

  if (!ready) return <PageLoading />;

  return children;
}
