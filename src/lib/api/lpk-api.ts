import { api, apiData, openApiFile, toOutcome, type Outcome } from "@/lib/api/client";
import { cacheFill } from "@/lib/api/remote-cache";
import { isApiMode } from "@/lib/api/config";
import * as local from "@/lib/lpk-account-storage";
import { lpkRouteId } from "@/lib/participant-id";
import type { LpkMitraAccount } from "@/types/lpk-account";

type LpkRow = {
  id_lpk: number;
  urutan: number;
  kode: string;
  nama_lpk: string;
  kota: string;
  contact_name: string | null;
  contact_phone: string | null;
  mou_start: string | null;
  mou_end: string | null;
  mou_file: string | null;
  mou_file_name: string | null;
  mou_expired: boolean;
  user_id: number;
  user_name: string;
  is_active: number;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
};

function fromRow(row: LpkRow): LpkMitraAccount {
  return {
    id: lpkRouteId(row.urutan),
    dbId: row.id_lpk,
    code: row.kode,
    name: row.nama_lpk,
    userName: row.user_name,
    kota: row.kota,
    password: "",
    isActive: Number(row.is_active) === 1,
    contactName: row.contact_name ?? "",
    contactPhone: row.contact_phone ?? "",
    mouStart: row.mou_start ?? "",
    mouEnd: row.mou_end ?? "",
    mouFile: row.mou_file ?? "",
    mouFileName: row.mou_file_name ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by ?? "",
    updatedBy: row.updated_by ?? "",
  };
}

export type LpkMouInput = {
  contactName: string;
  contactPhone: string;
  mouStart: string;
  mouEnd: string;
};

export type LpkCreateInput = LpkMouInput & {
  name: string;
  userName: string;
  kota: string;
  password: string;
  mouFile?: File | null;
};

/** Hasil simpan. `warning` terisi bila data tersimpan tetapi PDF MOU gagal diunggah. */
export type LpkSaveResult = { ok: true; warning?: string } | { ok: false; message: string };

export async function listLpkAccounts(): Promise<LpkMitraAccount[]> {
  if (!isApiMode()) return local.seedLpkAccountsIfEmpty();
  const rows = await apiData(api.get<LpkRow[]>("lpk/list"));
  const accounts = (rows ?? []).map(fromRow);
  cacheFill("lpkAccounts", accounts);
  return accounts;
}

/** Akun LPK yang sedang login. Mode demo memakai LPK pertama. */
export async function getMyLpkAccount(): Promise<LpkMitraAccount | null> {
  if (!isApiMode()) return local.seedLpkAccountsIfEmpty().find((item) => item.id === "lpk-01") ?? null;
  const row = await apiData(api.get<LpkRow>("lpk/me"));
  const account = row ? fromRow(row) : null;
  cacheFill("lpkAccounts", account ? [account] : []);
  return account;
}

function requireDbId(account: LpkMitraAccount): number | null {
  return account.dbId && account.dbId > 0 ? account.dbId : null;
}

async function uploadMou(idLpk: number, file: File): Promise<Outcome> {
  const form = new FormData();
  form.append("id_lpk", String(idLpk));
  form.append("file", file);
  return toOutcome(await api.post("lpk/upload-mou", form));
}

function withUpload(upload: Outcome | null): LpkSaveResult {
  if (upload && !upload.ok) return { ok: true, warning: `PDF MOU gagal diunggah: ${upload.message}` };
  return { ok: true };
}

function usernameTakenLocally(userName: string, exceptId?: string) {
  const key = userName.trim().toUpperCase();
  return local.loadLpkAccounts().some((item) => item.id !== exceptId && item.userName === key);
}

export async function createLpkAccount(input: LpkCreateInput): Promise<LpkSaveResult> {
  if (!isApiMode()) {
    if (usernameTakenLocally(input.userName)) return { ok: false, message: "Username sudah dipakai." };
    local.createLpkAccount({
      name: input.name,
      userName: input.userName,
      kota: input.kota,
      password: input.password.trim(),
      contactName: input.contactName,
      contactPhone: input.contactPhone,
      mouStart: input.mouStart,
      mouEnd: input.mouEnd,
      mouFileName: input.mouFile?.name ?? "",
    });
    return { ok: true };
  }
  const res = await api.post<LpkRow>("lpk/create", {
    nama_lpk: input.name,
    user_name: input.userName,
    kota: input.kota,
    user_password: input.password,
    contact_name: input.contactName,
    contact_phone: input.contactPhone,
    mou_start: input.mouStart,
    mou_end: input.mouEnd,
  });
  if (res.status !== 200 || !res.data) return { ok: false, message: res.message || "Gagal membuat akun LPK." };
  return withUpload(input.mouFile ? await uploadMou(res.data.id_lpk, input.mouFile) : null);
}

export async function updateLpkProfile(
  account: LpkMitraAccount,
  patch: { name: string; userName: string; kota: string },
): Promise<Outcome> {
  if (!isApiMode()) {
    if (usernameTakenLocally(patch.userName, account.id)) {
      return { ok: false, message: "Username sudah dipakai akun LPK lain." };
    }
    local.updateLpkAccount(account.id, {
      name: patch.name.trim().toUpperCase(),
      userName: patch.userName.trim().toUpperCase(),
      kota: patch.kota.trim(),
    });
    return { ok: true };
  }
  const idLpk = requireDbId(account);
  if (!idLpk) return { ok: false, message: "LPK tidak ditemukan." };
  return toOutcome(
    await api.put("lpk/update", { id_lpk: idLpk, nama_lpk: patch.name, user_name: patch.userName, kota: patch.kota }),
  );
}

export async function updateLpkMou(
  account: LpkMitraAccount,
  input: LpkMouInput,
  file?: File | null,
): Promise<LpkSaveResult> {
  if (!isApiMode()) {
    local.updateLpkAccount(account.id, { ...input, mouFileName: file?.name ?? account.mouFileName ?? "" });
    return { ok: true };
  }
  const idLpk = requireDbId(account);
  if (!idLpk) return { ok: false, message: "LPK tidak ditemukan." };
  const res = await api.put("lpk/update-mou", {
    id_lpk: idLpk,
    contact_name: input.contactName,
    contact_phone: input.contactPhone,
    mou_start: input.mouStart,
    mou_end: input.mouEnd,
  });
  if (res.status !== 200) return { ok: false, message: res.message || "Gagal memperbarui MOU." };
  return withUpload(file ? await uploadMou(idLpk, file) : null);
}

export async function updateLpkPassword(account: LpkMitraAccount, password: string): Promise<Outcome> {
  if (!isApiMode()) {
    local.updateLpkAccount(account.id, { password: password.trim() });
    return { ok: true };
  }
  const idLpk = requireDbId(account);
  if (!idLpk) return { ok: false, message: "LPK tidak ditemukan." };
  return toOutcome(await api.put("lpk/update-password", { id_lpk: idLpk, user_password: password }));
}

export async function setLpkActive(account: LpkMitraAccount, isActive: boolean): Promise<Outcome> {
  if (!isApiMode()) {
    local.updateLpkAccount(account.id, { isActive });
    return { ok: true };
  }
  const idLpk = requireDbId(account);
  if (!idLpk) return { ok: false, message: "LPK tidak ditemukan." };
  return toOutcome(await api.put("lpk/set-active", { id_lpk: idLpk, is_active: isActive ? 1 : 0 }));
}

export async function deleteLpkAccount(account: LpkMitraAccount): Promise<Outcome> {
  if (!isApiMode()) {
    local.deleteLpkAccountPermanent(account.id);
    return { ok: true };
  }
  const idLpk = requireDbId(account);
  if (!idLpk) return { ok: false, message: "LPK tidak ditemukan." };
  return toOutcome(await api.put("lpk/delete", { id_lpk: idLpk }));
}

/** Hanya tersedia di mode API: file MOU demo tidak pernah diunggah ke mana pun. */
export function canOpenLpkMou(account: LpkMitraAccount): boolean {
  return isApiMode() && Boolean(account.mouFile);
}

export async function openLpkMouFile(account: LpkMitraAccount): Promise<Outcome> {
  if (!account.mouFile) return { ok: false, message: "File MOU belum diunggah." };
  return openApiFile("mou", account.mouFile);
}
