"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Settings, X } from "lucide-react";
import { leaveToLogin } from "@/lib/api/auth-api";
import { portalLinksFor, type AuthUser, type PortalLink } from "@/lib/api/auth-session";

const AccessShellContext = createContext(false);

/** True bila halaman sedang di dalam menu hamburger akun multi-portal. */
export function useInAccessShell() {
  return useContext(AccessShellContext);
}

export const SHELL_SETTING_EVENT = "fti-shell-setting";

type ShellSetting =
  | { href: string; label: string; labelJa?: string }
  | { event: string; label: string };

function settingsForPath(pathname: string): ShellSetting[] {
  if (pathname === "/fti" || pathname.startsWith("/fti/")) {
    return [
      { href: "/fti/student-account-management", label: "Student Account Management", labelJa: "学生アカウント管理" },
      { href: "/fti/change-password", label: "Change Password", labelJa: "パスワード変更" },
    ];
  }
  if (pathname === "/dokumen" || pathname.startsWith("/dokumen/")) {
    return [{ href: "/dokumen/ganti-password", label: "Ganti Password", labelJa: "パスワード変更" }];
  }
  if (pathname === "/finance" || pathname.startsWith("/finance/")) {
    return [
      { event: "finance:prices", label: "Master harga" },
      { event: "finance:password", label: "Edit password" },
    ];
  }
  return [];
}

function linkIsActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu portal. Hanya untuk akun yang boleh membuka lebih dari satu halaman. */
export function AccessShell({ user, children }: { user: AuthUser; children: ReactNode }) {
  const links = portalLinksFor(user);
  if (links.length < 2) return children;
  return (
    <AccessShellContext.Provider value={true}>
      <MultiAccessFrame user={user} links={links}>
        {children}
      </MultiAccessFrame>
    </AccessShellContext.Provider>
  );
}

function MultiAccessFrame({
  user,
  links,
  children,
}: {
  user: AuthUser;
  links: PortalLink[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = links.find((item) => linkIsActive(pathname, item.href));
  const settings = settingsForPath(pathname);

  useEffect(() => {
    queueMicrotask(() => setOpen(false));
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const logout = () => {
    leaveToLogin();
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#fdf8fa]">
      <header className="z-50 flex h-12 shrink-0 items-center gap-2 border-b border-[#e5e7eb] bg-white px-2 sm:gap-3 sm:px-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="portal-menu"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#e5e7eb] text-gray-700 hover:border-primary-pink hover:text-primary-pink"
        >
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          <span className="sr-only">{open ? "Tutup menu portal" : "Buka menu portal"}</span>
        </button>
        <p className="min-w-0 truncate font-[family-name:var(--font-montserrat)] text-[11px] font-bold uppercase tracking-wider text-gray-900 sm:text-xs">
          {current?.label ?? "Pilih portal"}
        </p>
        <p className="ml-auto hidden min-w-0 truncate font-mono text-[11px] text-[#be185d] sm:block">{user.user_name}</p>
      </header>

      <div className="relative min-h-0 flex-1">
        {open ? (
          <button
            type="button"
            className="absolute inset-0 z-30 bg-black/40"
            aria-label="Tutup menu portal"
            onClick={() => setOpen(false)}
          />
        ) : null}

        <aside
          id="portal-menu"
          aria-hidden={!open}
          inert={open ? undefined : true}
          className={`absolute inset-y-0 left-0 z-40 flex w-[min(18rem,calc(100vw-2.75rem))] flex-col border-r border-[#e5e7eb] bg-white shadow-lg transition-transform duration-200 ${
            open ? "translate-x-0" : "-translate-x-full pointer-events-none"
          }`}
        >
          <div className="border-b border-[#e5e7eb] px-4 py-3">
            <p className="font-serif text-base leading-tight text-gray-900">{user.name}</p>
            <p className="mt-1 break-all font-mono text-[11px] text-[#be185d]">{user.user_name}</p>
          </div>
          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-2">
            <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">Portal akun ini</p>
            {links.map((item) => {
              const active = linkIsActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`block px-2.5 py-2 font-[family-name:var(--font-montserrat)] text-[11px] font-bold uppercase leading-snug tracking-wide ${
                    active
                      ? "border border-primary-pink/40 bg-primary-pink-light text-gray-900"
                      : "border border-transparent text-gray-600 hover:border-[#e5e7eb] hover:bg-[#fdf8fa] hover:text-gray-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {settings.length > 0 ? (
            <div className="shrink-0 border-t border-[#e5e7eb] px-2 py-2">
              <p className="flex items-center gap-2 px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                <Settings size={14} strokeWidth={1.5} />
                Pengaturan
              </p>
              {settings.map((item) => {
                const key = "href" in item ? item.href : item.event;
                const active = "href" in item && linkIsActive(pathname, item.href);
                const className = `block px-2.5 py-2 ${
                  active
                    ? "border border-primary-pink/40 bg-primary-pink-light text-gray-900"
                    : "border border-transparent text-gray-700 hover:border-[#e5e7eb] hover:bg-[#fdf8fa]"
                }`;
                const body = (
                  <>
                    <span className="block text-xs font-medium leading-snug">{item.label}</span>
                    {"labelJa" in item && item.labelJa ? (
                      <span className="mt-0.5 block text-[10px] tracking-wide text-gray-500">{item.labelJa}</span>
                    ) : null}
                  </>
                );
                if ("href" in item) {
                  return (
                    <Link key={key} href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className={className}>
                      {body}
                    </Link>
                  );
                }
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      window.dispatchEvent(new CustomEvent(SHELL_SETTING_EVENT, { detail: item.event }));
                    }}
                    className={`${className} w-full text-left`}
                  >
                    {body}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="border-t border-[#e5e7eb] p-2">
            <button
              type="button"
              onClick={logout}
              className="inline-flex w-full items-center justify-center gap-2 border border-[#e5e7eb] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-600 hover:border-primary-pink hover:text-primary-pink"
            >
              <LogOut size={14} strokeWidth={1.5} />
              Keluar
            </button>
          </div>
        </aside>

        <div className="h-full overflow-auto [&_.h-dvh]:!h-full [&_.max-h-dvh]:!max-h-full [&_.min-h-screen]:!min-h-full">
          {children}
        </div>
      </div>
    </div>
  );
}
