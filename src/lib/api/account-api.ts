import { api, apiData, toOutcome, type Outcome } from "@/lib/api/client";
import { isApiMode } from "@/lib/api/config";
import * as local from "@/lib/portal-accounts";
import type { PortalAccessId, PortalAccount, PortalAccountInput } from "@/lib/portal-accounts";

type AccountRow = {
  user_id: number;
  name: string;
  user_name: string;
  is_superadmin: number;
  is_active: number;
  access: PortalAccessId[] | null;
  created_at: string;
  updated_at: string;
};

function fromRow(row: AccountRow): PortalAccount {
  return {
    id: String(row.user_id),
    displayName: row.name,
    userName: row.user_name,
    password: "",
    access: row.access ?? [],
    isActive: Number(row.is_active) === 1,
    protected: Number(row.is_superadmin) === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPortalAccounts(): Promise<PortalAccount[]> {
  if (!isApiMode()) return local.seedPortalAccounts();
  const rows = await apiData(api.get<AccountRow[]>("account/list"));
  return (rows ?? []).map(fromRow);
}

export async function createPortalAccount(
  input: PortalAccountInput,
): Promise<{ ok: true; account: PortalAccount } | { ok: false; message: string }> {
  if (!isApiMode()) return local.createPortalAccount(input);
  const res = await api.post<AccountRow>("account/create", {
    name: input.displayName,
    user_name: input.userName,
    user_password: input.password,
    access: input.access,
  });
  if (res.status !== 200 || !res.data) return { ok: false, message: res.message || "Gagal membuat akun." };
  return { ok: true, account: fromRow(res.data) };
}

export async function updatePortalAccount(
  account: PortalAccount,
  patch: { displayName: string; userName: string; access: PortalAccessId[] },
): Promise<Outcome> {
  if (!isApiMode()) return local.updatePortalAccount(account.id, patch);
  return toOutcome(
    await api.put("account/update", {
      user_id: Number(account.id),
      name: patch.displayName,
      user_name: patch.userName,
      access: patch.access,
    }),
  );
}

export async function setPortalAccountActive(account: PortalAccount, isActive: boolean): Promise<Outcome> {
  if (!isApiMode()) return local.updatePortalAccount(account.id, { isActive });
  return toOutcome(await api.put("account/set-active", { user_id: Number(account.id), is_active: isActive ? 1 : 0 }));
}

export async function updatePortalAccountPassword(account: PortalAccount, password: string): Promise<Outcome> {
  if (!isApiMode()) return local.updatePortalAccountPassword(account.id, password);
  return toOutcome(await api.put("account/update-password", { user_id: Number(account.id), user_password: password }));
}

export async function deletePortalAccount(account: PortalAccount): Promise<Outcome> {
  if (!isApiMode()) return local.deletePortalAccount(account.id);
  return toOutcome(await api.put("account/delete", { user_id: Number(account.id) }));
}
