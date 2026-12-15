"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isApiMode } from "@/lib/api/config";
import { fetchMe, goToLogin, leaveToLogin } from "@/lib/api/auth-api";
import { AccessShell } from "@/components/AccessShell";
import { meetsRequirement, portalLinksFor, type AuthUser, type GateRequirement } from "@/lib/api/auth-session";
import { PageLoading } from "@/components/PageLoading";
import { portalLabel } from "@/lib/portal-accounts";

function requirementLabel(requirement: GateRequirement) {
  if (requirement === "lpk") return "LPK Mitra";
  if (requirement === "siswa") return "Daftar Pribadi";
  if (requirement === "superadmin") return "Account Management";
  return portalLabel(requirement);
}

/** Mode demo: halaman tetap terbuka seperti sebelumnya. Mode API: wajib login dan punya akses. */
export function PortalAccessGate({ access, children }: { access: GateRequirement; children: ReactNode }) {
  if (!isApiMode()) return children;
  return <ApiGate access={access}>{children}</ApiGate>;
}

type GateState =
  | { kind: "checking"; path: string }
  | { kind: "ok"; path: string; user: AuthUser }
  | { kind: "denied"; path: string; user: AuthUser }
  | { kind: "error"; path: string; message: string };

function ApiGate({ access, children }: { access: GateRequirement; children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<GateState>({ kind: "checking", path: pathname });
  const [attempt, setAttempt] = useState(0);
  const visible = state.path === pathname ? state : { kind: "checking" as const, path: pathname };

  useEffect(() => {
    let cancelled = false;
    fetchMe().then((result) => {
      if (cancelled) return;
      if (result.status === "guest") {
        goToLogin();
        return;
      }
      if (result.status === "error") {
        setState({ kind: "error", path: pathname, message: result.message });
        return;
      }
      setState(
        meetsRequirement(result.user, access)
          ? { kind: "ok", path: pathname, user: result.user }
          : { kind: "denied", path: pathname, user: result.user },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [access, pathname, attempt]);

  if (visible.kind === "ok") return <AccessShell user={visible.user}>{children}</AccessShell>;

  if (visible.kind === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fdf8fa] p-6 font-sans text-matte-black">
        <div className="w-full max-w-md border border-[#e5e7eb] bg-white px-8 py-10 text-center">
          <p className="text-sm leading-relaxed text-gray-600">{visible.message}</p>
          <button
            type="button"
            className="btn-primary mt-6 w-full"
            onClick={() => {
              setState({ kind: "checking", path: pathname });
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      </main>
    );
  }

  if (visible.kind === "denied") {
    const links = portalLinksFor(visible.user);
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fdf8fa] p-6 font-sans text-matte-black">
        <div className="w-full max-w-md border border-[#e5e7eb] bg-white px-8 py-10 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-text-gray">Akses ditolak</p>
          <h1 className="mt-3 font-serif text-2xl text-gray-900">{requirementLabel(access)}</h1>
          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            Akun <span className="font-semibold text-[#be185d]">{visible.user.name}</span> tidak punya akses ke{" "}
            {requirementLabel(access)}.
          </p>
          {links.length > 0 ? (
            <div className="mt-6 space-y-2 text-left">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Portal yang bisa dibuka</p>
              {links.map((item) => (
                <Link key={item.href} href={item.href} className="portal-btn block text-center">
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ) : null}
          <button
            type="button"
            className="btn-primary mt-6 w-full"
            onClick={() => leaveToLogin()}
          >
            Keluar
          </button>
        </div>
      </main>
    );
  }

  return <PageLoading />;
}
