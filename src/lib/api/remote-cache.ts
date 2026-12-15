import { toast } from "react-hot-toast";
import { api, type ApiResult } from "@/lib/api/client";
import { getAuthUser, type AuthUser } from "@/lib/api/auth-session";
import { isApiMode } from "@/lib/api/config";

export type Bucket =
  | "kelas"
  | "akun"
  | "lpkAccounts"
  | "lpkStudents"
  | "ftiEntries"
  | "jobs"
  | "programs"
  | "invoices"
  | "absensi"
  | "progress"
  | "coe"
  | "jobTypes"
  | "cv";

const mem = new Map<Bucket, unknown>();
let chain: Promise<void> = Promise.resolve();
let hydratedUser = "";

export function cacheGet<T>(key: Bucket): T | undefined {
  return mem.has(key) ? (mem.get(key) as T) : undefined;
}

export function cacheFill<T>(key: Bucket, value: T) {
  mem.set(key, value);
}

export function clearRemoteCache() {
  mem.clear();
  hydratedUser = "";
}

function remember<T>(res: ApiResult<T>, key: Bucket, empty: T) {
  if (res.status !== 200) return res;
  cacheFill(key, res.data ?? empty);
  return res;
}

async function pull<T>(key: Bucket, path: string, empty: T) {
  return remember(await api.get<T>(path), key, empty);
}

function queue(save: () => Promise<ApiResult>) {
  chain = chain
    .then(async () => {
      const res = await save();
      if (res.status !== 200) toast.error(res.message || "Gagal menyimpan ke server.");
    })
    .catch(() => {
      toast.error("Gagal menyimpan ke server.");
    });
}

/** Simpan ke memori dulu, lalu kirim ke server berurutan. */
export function cacheSave<T>(key: Bucket, value: T, save: (value: T) => Promise<ApiResult>) {
  mem.set(key, value);
  const snapshot = value;
  queue(() => save(snapshot));
}

export async function refreshKelas() {
  return pull("kelas", "kelas/list", [] as unknown[]);
}

export async function refreshAkun() {
  const [active, inactive] = await Promise.all([
    api.get<unknown[]>("siswa-akun/active"),
    api.get<unknown[]>("siswa-akun/inactive"),
  ]);
  if (active.status === 200 && inactive.status === 200) {
    cacheFill("akun", [...(active.data ?? []), ...(inactive.data ?? [])]);
  }
  return active.status === 200 ? active : inactive;
}

function staffHas(user: AuthUser, portal: AuthUser["access"][number]) {
  return user.role === "staff" && user.access.includes(portal);
}

/** Ambil data yang boleh dilihat akun ini. Melempar bila server error (query belum dijalankan). */
export async function hydrateRemote() {
  if (!isApiMode()) return;
  const user = getAuthUser();
  if (!user) return;
  if (hydratedUser === `${user.user_id}:${user.user_name}`) return;

  const tasks: Array<Promise<ApiResult>> = [];
  const take = (job: Promise<ApiResult>) => {
    tasks.push(job);
    return job;
  };

  if (staffHas(user, "fti") || staffHas(user, "guru")) {
    take(refreshKelas());
    take(refreshAkun());
  }
  if (user.role === "lpk") {
    take(import("@/lib/api/lpk-api").then((mod) => mod.getMyLpkAccount().then(() => ({ status: 200 }))));
    take(pull("lpkStudents", "siswa/list-lpk", []));
    take(pull("jobs", "job/list", []));
  }
  if (staffHas(user, "fti")) {
    take(import("@/lib/api/lpk-api").then((mod) => mod.listLpkAccounts().then(() => ({ status: 200 }))));
    take(pull("lpkStudents", "siswa/list-lpk", []));
    take(pull("ftiEntries", "siswa/list-fti", []));
    take(pull("jobs", "job/list", []));
    take(pull("jobTypes", "doc/job-types", []));
  }
  if ((staffHas(user, "guru") || staffHas(user, "dokumen") || staffHas(user, "finance")) && !staffHas(user, "fti")) {
    take(pull("ftiEntries", "siswa/list-fti", []));
  }
  if (
    (staffHas(user, "ys") || staffHas(user, "guru") || staffHas(user, "dokumen") || staffHas(user, "finance")) &&
    !staffHas(user, "fti")
  ) {
    take(pull("lpkStudents", "siswa/list-lpk", []));
  }
  if (
    (staffHas(user, "ys") || staffHas(user, "dokumen") || staffHas(user, "finance")) &&
    !staffHas(user, "fti") &&
    !staffHas(user, "guru")
  ) {
    take(refreshAkun());
  }
  if (staffHas(user, "ys") && !staffHas(user, "fti")) take(pull("jobs", "job/list", []));
  if (staffHas(user, "finance")) {
    take(pull("programs", "finance/programs", []));
    take(pull("invoices", "finance/invoices", []));
  }
  if (staffHas(user, "guru")) {
    take(pull("absensi", "doc/absensi", null));
    take(pull("progress", "doc/progress", null));
  }
  if (staffHas(user, "dokumen")) take(pull("coe", "doc/coe", []));
  if (user.role === "siswa") {
    take(pull("ftiEntries", "siswa/list-fti", []));
    take(pull("cv", "doc/cv", null));
  }

  const results = await Promise.all(tasks);
  const failed = results.find((res) => res.status === 500 || res.status === 0);
  if (failed) throw new Error(failed.message || "Data server belum siap. Jalankan query terbaru di DBgate, lalu muat ulang.");
  hydratedUser = `${user.user_id}:${user.user_name}`;
}
