import { api, toOutcome, type Outcome } from "@/lib/api/client";
import { clearAuth, getAuthToken, saveAuth, setAuthUser, type AuthUser } from "@/lib/api/auth-session";
import { clearRemoteCache, hydrateRemote } from "@/lib/api/remote-cache";

export async function loginApi(
  userName: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; message: string }> {
  const res = await api.post<AuthUser>("auth/login", {
    user_name: userName.trim(),
    user_password: password.trim(),
  });
  if (res.status !== 200 || !res.token || !res.data) {
    return { ok: false, message: res.message || "Login gagal." };
  }
  saveAuth(res.token, res.data);
  clearRemoteCache();
  try {
    await hydrateRemote();
  } catch {
    clearRemoteCache();
  }
  return { ok: true, user: res.data };
}

export type MeResult =
  | { status: "ok"; user: AuthUser }
  | { status: "guest" }
  | { status: "error"; message: string };

/** Akun terbaru dari server. "guest" berarti belum login atau sesinya sudah tidak berlaku. */
export async function fetchMe(): Promise<MeResult> {
  if (!getAuthToken()) return { status: "guest" };
  const res = await api.get<AuthUser>("auth/me");
  if (res.status === 200 && res.data) {
    setAuthUser(res.data);
    return { status: "ok", user: res.data };
  }
  if (res.status === 401) return { status: "guest" };
  return { status: "error", message: res.message || "Gagal memeriksa sesi login." };
}

export function logoutApi() {
  void api.post("auth/logout");
  clearAuth();
  clearRemoteCache();
}

/** Pindah ke login dan mengganti entri riwayat ini, supaya Back tidak kembali ke halaman akun. */
export function goToLogin() {
  window.location.replace("/login");
}

export function leaveToLogin() {
  logoutApi();
  goToLogin();
}

export async function changePasswordApi(currentPassword: string, newPassword: string): Promise<Outcome> {
  return toOutcome(
    await api.put("auth/change-password", { current_password: currentPassword, new_password: newPassword }),
  );
}
