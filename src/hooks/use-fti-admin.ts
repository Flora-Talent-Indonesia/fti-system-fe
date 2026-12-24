"use client";

import { useEffect, useState } from "react";
import { isFtiAdmin } from "@/lib/portal-session";

export function useFtiAdmin() {
  const [ftiAdmin, setFtiAdmin] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setFtiAdmin(isFtiAdmin());
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return ftiAdmin;
}
