"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { leaveToLogin } from "@/lib/api/auth-api";
import { isApiMode } from "@/lib/api/config";

type LogoutLinkProps = Omit<ComponentProps<typeof Link>, "href"> & { href?: string };

/** Mode demo: link biasa. Mode API: sesi dihapus lalu ke halaman login. */
export function LogoutLink({ href = "/", onClick, ...props }: LogoutLinkProps) {
  return (
    <Link
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!isApiMode() || event.defaultPrevented) return;
        event.preventDefault();
        leaveToLogin();
      }}
    />
  );
}
