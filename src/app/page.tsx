"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { LogoutLink } from "@/components/LogoutLink";
import { PageLoading } from "@/components/PageLoading";
import { PortalPageBackground } from "@/components/PortalPageBackground";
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

type HomeView = "public" | "loading" | "login" | "mine" | "empty";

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
        setView("login");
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

  if (view === "login") {
    return (
      <HomeFrame>
        <div className="relative z-10 flex w-full max-w-md flex-col items-center border border-[#e5e7eb] bg-white p-8 sm:p-10 md:p-12">
          <Image
            src="/logo/logo-fti.png"
            alt="Flora Talent Indonesia"
            width={224}
            height={121}
            priority
            unoptimized
            className="mb-8 h-auto w-48 object-contain"
          />
          <LoginForm />
        </div>
      </HomeFrame>
    );
  }

  if (view === "empty" && user) {
    return (
      <HomeFrame>
        <div className="relative z-10 w-full max-w-md border border-[#e5e7eb] bg-white px-8 py-10 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-text-gray">Flora Talent Indonesia</p>
          <h1 className="mt-3 font-bold text-2xl text-gray-900">{user.name}</h1>
          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            Akun ini belum punya portal. Minta superadmin mencentang portal di Account Management.
          </p>
          <LogoutLink
            href="/"
            className="mt-6 inline-flex items-center justify-center gap-2 border border-[#e5e7eb] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:border-primary-pink hover:text-primary-pink"
          >
            <LogOut size={14} strokeWidth={1.5} />
            Keluar
          </LogoutLink>
        </div>
      </HomeFrame>
    );
  }

  if (view === "mine" && user) {
    return <PortalMenu items={portalLinksFor(user)} accountName={user.name} />;
  }

  return <PortalMenu items={PORTAL_ITEMS} />;
}

function HomeFrame({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fdf8fa] p-6 font-sans text-matte-black">
      <PortalPageBackground />
      {children}
    </main>
  );
}

function PortalMenu({
  items,
  accountName,
}: {
  items: readonly { label: string; href: string }[];
  accountName?: string;
}) {
  return (
    <HomeFrame>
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
          {accountName ? (
            <p className="text-center text-sm text-gray-700">
              Selamat datang, <span className="font-semibold text-[#be185d]">{accountName}</span>
            </p>
          ) : null}
        </div>

        <div className="w-full space-y-4">
          {items.map(({ label, href }) => (
            <Link key={label} href={href} className="portal-btn block text-center">
              <span>{label}</span>
            </Link>
          ))}
        </div>

        {accountName ? (
          <LogoutLink
            href="/"
            className="mt-8 inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:text-primary-pink"
          >
            <LogOut size={14} strokeWidth={1.5} />
            Keluar
          </LogoutLink>
        ) : null}
      </div>
    </HomeFrame>
  );
}
