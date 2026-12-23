"use client";

import type { ReactNode } from "react";
import type { AuthUser } from "@/lib/api/auth-session";

export const SHELL_SETTING_EVENT = "fti-shell-setting";

/** Halaman portal memakai header aslinya. Pindah portal dilakukan dari halaman depan. */
export function useInAccessShell() {
  return false;
}

export function AccessShell({ children }: { user: AuthUser; children: ReactNode }) {
  return children;
}
