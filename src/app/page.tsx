"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AccessShell } from "@/components/AccessShell";
import { PageLoading } from "@/components/PageLoading";
import { isApiMode } from "@/lib/api/config";
import { getAuthUser, portalLinksFor, type AuthUser } from "@/lib/api/auth-session";

const PORTAL_ITEMS = [
  { label: "LPK MITRA", href: "/lpk-mitra" },
  { label: "FTI", href: "/fti" },
  { label: "YS", href: "/ys" },
  { label: "Daftar Siswa", href: "/daftar-pribadi" },
  { label: "Guru", href: "/guru-dashboard" },
  { label: "Finance Dashboard", href: "/finance" },
  { label: "Dokumen", href: "/dokumen" },
  { label: "Account Management", href: "/account-management" },
] as const;

type HomeView = "public" | "loading" | "mine" | "empty";

export default function HomePage() {
  const router = useRouter();
  const [view, setView] = useState<HomeView>(isApiMode() ? "loading" : "public");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!isApiMode()) return;
    let cancelled = false;
    const current = getAuthUser();
    queueMicrotask(() => {
      if (cancelled) return;
      if (!current) {
        router.replace("/login");
        return;
      }
      const links = portalLinksFor(current);
      if (links.length === 1) {
        router.replace(links[0].href);
        return;
      }
      setUser(current);
      setView(links.length === 0 ? "empty" : "mine");
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (view === "loading") return <PageLoading />;

  if (view === "empty" && user) {
    return (
      <AccessShell user={user}>
        <main className="flex min-h-full items-center justify-center bg-[#fdf8fa] p-6 font-sans text-matte-black">
          <div className="w-full max-w-md border border-[#e5e7eb] bg-white px-8 py-10 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-text-gray">Flora Talent Indonesia</p>
            <h1 className="mt-3 font-serif text-2xl text-gray-900">{user.name}</h1>
            <p className="mt-4 text-sm leading-relaxed text-gray-600">
              Akun ini belum punya portal. Minta superadmin mencentang portal di Account Management.
            </p>
          </div>
        </main>
      </AccessShell>
    );
  }

  if (view === "mine" && user) {
    return (
      <AccessShell user={user}>
        <PortalMenu items={portalLinksFor(user)} />
      </AccessShell>
    );
  }

  return <PortalMenu items={PORTAL_ITEMS} screen />;
}

function PortalMenu({
  items,
  screen = false,
}: {
  items: readonly { label: string; href: string }[];
  screen?: boolean;
}) {
  return (
    <main
      className={`relative flex items-center justify-center overflow-hidden bg-[#fdf8fa] p-6 font-sans text-matte-black ${
        screen ? "min-h-screen" : "min-h-full"
      }`}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 20c0-11.046 8.954-20 20-20v2c-9.941 0-18 8.059-18 18s8.059 18 18 18v2c-11.046 0-20-8.954-20-20zm-20 0c0-11.046 8.954-20 20-20v2C10.059 2 2 10.059 2 20s8.059 18 18 18v2c-11.046 0-20-8.954-20-20z' fill='%23FC809F' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center border border-[#e5e7eb] bg-white p-8 sm:p-10 md:p-12 lg:p-16">
        <div className="mb-6 w-56 sm:w-64 md:mb-8 md:w-72">
          <Image
            src="/logo/logo-fti.png"
            alt="Flora Talent Indonesia"
            width={288}
            height={156}
            priority
            unoptimized
            className="h-auto w-full object-contain"
          />
        </div>

        <h2 className="mb-6 text-center text-[9px] font-semibold uppercase tracking-[0.25em] text-text-gray md:mb-8 md:text-[10px] md:tracking-[0.3em]">
          System Administration
        </h2>

        <div className="mb-6 flex w-full max-w-[200px] items-center md:mb-8 md:max-w-xs">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#fc809f]/40 to-transparent" />
        </div>

        <div className="mb-8 flex flex-col items-center gap-1.5 md:mb-12 md:gap-2">
          <p className="text-center font-[family-name:var(--font-montserrat)] text-base font-bold uppercase tracking-[0.2em] text-matte-black md:text-lg md:tracking-[0.25em]">
            Flora Talent Indonesia
          </p>
        </div>

        <div className="w-full space-y-4">
          {items.map(({ label, href }) => (
            <Link key={label} href={href} className="portal-btn block text-center">
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
