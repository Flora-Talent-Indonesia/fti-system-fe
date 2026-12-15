import { changePasswordApi } from "@/lib/api/auth-api";
import { getAuthUser } from "@/lib/api/auth-session";
import type { Outcome } from "@/lib/api/client";
import { isApiMode } from "@/lib/api/config";
import type { FtiAdminAccount } from "@/lib/fti-admin-account";

/** Akun untuk form ganti password: akun yang login (mode API) atau akun demo. */
export function passwordFormAccount(loadDemo: () => FtiAdminAccount | null): FtiAdminAccount | null {
  if (!isApiMode()) return loadDemo();
  const user = getAuthUser();
  return user ? { userName: user.user_name, displayName: user.name, password: "" } : null;
}

export async function changeOwnPassword(
  currentPassword: string,
  nextPassword: string,
  changeDemo: (currentPassword: string, nextPassword: string) => Outcome,
): Promise<Outcome> {
  if (!isApiMode()) return changeDemo(currentPassword, nextPassword);
  return changePasswordApi(currentPassword, nextPassword);
}

export const API_PASSWORD_HINT = "Password baru langsung dipakai untuk login berikutnya.";
