import { API_BASE_URL } from "@/lib/api/config";
import { clearAuth, getAuthToken, setAuthNotice } from "@/lib/api/auth-session";

export type ApiResult<T = unknown> = {
  status: number;
  message?: string;
  data?: T;
  token?: string;
  created?: number;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export type Outcome = { ok: true } | { ok: false; message: string };

function buildUrl(path: string, params?: Record<string, string | number | undefined>) {
  const url = new URL(`${API_BASE_URL}/${path.replace(/^\/+/, "")}`);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

function handleUnauthorized(message?: string) {
  clearAuth();
  void import("@/lib/api/remote-cache").then((mod) => mod.clearRemoteCache());
  if (typeof window === "undefined" || window.location.pathname === "/") return;
  setAuthNotice(message || "Sesi login berakhir. Silakan masuk lagi.");
  window.location.assign("/");
}

async function request<T>(
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
  params?: Record<string, string | number | undefined>,
): Promise<ApiResult<T>> {
  const token = getAuthToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, params), { method, headers, body: payload });
  } catch {
    return { status: 0, message: "Server tidak bisa dihubungi. Pastikan backend berjalan." };
  }

  const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
  const result: ApiResult<T> = json ?? { status: res.status, message: res.statusText || "Respons server tidak valid." };
  if (res.status === 401 && token) handleUnauthorized(result.message);
  return result;
}

export const api = {
  get: <T>(path: string, params?: Record<string, string | number | undefined>) => request<T>("GET", path, undefined, params),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => request<T>("PUT", path, body),
};

/** Ambil `data` dari respons sukses, atau lempar ApiError dengan pesan dari server. */
export async function apiData<T>(pending: Promise<ApiResult<T>>): Promise<T> {
  const res = await pending;
  if (res.status !== 200) throw new ApiError(res.status, res.message || "Permintaan gagal.");
  return res.data as T;
}

export function toOutcome(res: ApiResult): Outcome {
  return res.status === 200 ? { ok: true } : { ok: false, message: res.message || "Permintaan gagal." };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan.";
}

function fileNameFromDisposition(header: string | null, fallback: string) {
  if (!header) return fallback;
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1]);
    } catch {
      return fallback;
    }
  }
  const plain = header.match(/filename="([^"]+)"/i);
  return plain?.[1] || fallback;
}

/** POST JSON lalu terima file binary, misalnya PDF atau ZIP CV. */
export async function apiBinary(
  path: string,
  body: unknown,
  fallbackName: string,
): Promise<{ blob: Blob; fileName: string }> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: "application/pdf, application/zip, application/json",
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path), { method: "POST", headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "Server tidak bisa dihubungi. Pastikan backend berjalan.");
  }

  if (res.status === 401 && token) {
    const json = (await res.json().catch(() => null)) as ApiResult | null;
    handleUnauthorized(json?.message);
    throw new ApiError(401, json?.message || "Sesi login berakhir. Silakan masuk lagi.");
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as ApiResult | null;
    throw new ApiError(res.status, json?.message || "File tidak bisa dibuat.");
  }
  return {
    blob: await res.blob(),
    fileName: fileNameFromDisposition(res.headers.get("Content-Disposition"), fallbackName),
  };
}

/** File privat butuh header Authorization, jadi diunduh sebagai blob lalu dibuka di tab baru. */
export async function openApiFile(folder: string, filename: string): Promise<Outcome> {
  const token = getAuthToken();
  // Tab dibuka sebelum await supaya tidak diblokir popup blocker.
  const tab = window.open("about:blank", "_blank");
  const fail = (message: string): Outcome => {
    tab?.close();
    return { ok: false, message };
  };
  let res: Response;
  try {
    res = await fetch(buildUrl(`files/${encodeURIComponent(folder)}/${encodeURIComponent(filename)}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    return fail("Server tidak bisa dihubungi.");
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as ApiResult | null;
    if (res.status === 401 && token) handleUnauthorized(json?.message);
    return fail(json?.message || "File tidak bisa dibuka.");
  }
  const url = URL.createObjectURL(await res.blob());
  if (tab) {
    tab.location.href = url;
  } else {
    window.location.assign(url);
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { ok: true };
}
