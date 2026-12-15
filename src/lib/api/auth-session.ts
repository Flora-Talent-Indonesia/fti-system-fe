import { PORTAL_ACCESS_OPTIONS, portalAccessForPath, type PortalAccessId } from "@/lib/portal-accounts";

export type AuthRole = "staff" | "lpk" | "siswa";

export type AuthUser = {
  user_id: number;
  name: string;
  user_name: string;
  role: AuthRole;
  is_superadmin: boolean;
  is_active: boolean;
  access: PortalAccessId[];
  lpk?: {
    id_lpk: number;
    urutan: number;
    kode: string;
    nama_lpk: string;
    mou_end: string | null;
    mou_expired: boolean;
  } | null;
};

/** Gerbang selain portal staff: LPK Mitra dan Account Management. */
export type GateRequirement = PortalAccessId | "lpk" | "siswa" | "superadmin";

const TOKEN_KEY = "fti_auth_token";
const USER_KEY = "fti_auth_user";
const NOTICE_KEY = "fti_auth_notice";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setAuthUser(user: AuthUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  setAuthUser(user);
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Pesan yang ditampilkan halaman login setelah sesi dihentikan server. */
export function setAuthNotice(message: string) {
  sessionStorage.setItem(NOTICE_KEY, message);
}

export function takeAuthNotice(): string | null {
  if (typeof window === "undefined") return null;
  const message = sessionStorage.getItem(NOTICE_KEY);
  sessionStorage.removeItem(NOTICE_KEY);
  return message;
}

export function meetsRequirement(user: AuthUser, requirement: GateRequirement): boolean {
  if (requirement === "lpk") return user.role === "lpk";
  if (requirement === "siswa") return user.role === "siswa";
  if (requirement === "superadmin") return user.role === "staff" && user.is_superadmin;
  return user.role === "staff" && user.access.includes(requirement);
}

export function requirementForPath(path: string): GateRequirement | null {
  const clean = (path.split("?")[0] || "").replace(/\/+$/, "") || "/";
  if (clean === "/lpk-mitra" || clean.startsWith("/lpk-mitra/")) return "lpk";
  if (clean === "/daftar-pribadi" || clean.startsWith("/daftar-pribadi/")) return "siswa";
  if (clean === "/account-management" || clean.startsWith("/account-management/")) return "superadmin";
  return portalAccessForPath(clean);
}

export type PortalLink = { href: string; label: string };

/** Portal yang boleh dibuka akun ini, urutannya sama dengan centang di Account Management. */
export function portalLinksFor(user: AuthUser): PortalLink[] {
  if (user.role === "lpk") return [{ href: "/lpk-mitra", label: "LPK Mitra" }];
  if (user.role === "siswa") return [{ href: "/daftar-pribadi", label: "Daftar Siswa" }];
  const access = Array.isArray(user.access) ? user.access : [];
  const links: PortalLink[] = PORTAL_ACCESS_OPTIONS.filter((option) => access.includes(option.id)).map((option) => ({
    href: option.path,
    label: option.label,
  }));
  if (user.is_superadmin) links.push({ href: "/account-management", label: "Account Management" });
  return links;
}

/** Halaman pertama setelah login, sesuai jenis akun. */
export function homePathFor(user: AuthUser): string {
  if (user.role === "lpk") return "/lpk-mitra";
  if (user.role === "siswa") return "/daftar-pribadi";
  const first = PORTAL_ACCESS_OPTIONS.find((option) => user.access.includes(option.id));
  if (first) return first.path;
  return user.is_superadmin ? "/account-management" : "/";
}

/** Hanya path internal yang boleh dipakai sebagai tujuan redirect. */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/login/")) return null;
  return next;
}
