import { api } from "@/lib/api/client";
import { isApiMode } from "@/lib/api/config";
import { cacheGet, cacheSave } from "@/lib/api/remote-cache";

const STORAGE_KEY = "flora_job_type_master_v1";

const DEFAULT_JOB_TYPES = [
  "Kaigo",
  "Driver",
  "Pengelasan",
  "Manufaktur",
  "Pertanian",
  "Pengolahan makanan",
  "Konstruksi",
];

export function loadJobTypes(): string[] {
  if (isApiMode()) return mergeTypes(cacheGet<string[]>("jobTypes") ?? []);
  if (typeof window === "undefined") return [...DEFAULT_JOB_TYPES];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const extra = raw ? (JSON.parse(raw) as string[]) : [];
    return mergeTypes(Array.isArray(extra) ? extra : []);
  } catch {
    return [...DEFAULT_JOB_TYPES];
  }
}

function mergeTypes(extra: string[]) {
  const merged = [...DEFAULT_JOB_TYPES, ...extra];
  return Array.from(new Set(merged.map((item) => item.trim()).filter(Boolean)));
}

export function addJobType(name: string): string[] {
  const clean = name.trim();
  if (!clean) return loadJobTypes();
  if (isApiMode()) {
    const extra = [...(cacheGet<string[]>("jobTypes") ?? [])];
    if (!mergeTypes(extra).some((item) => item.toLocaleLowerCase("id") === clean.toLocaleLowerCase("id"))) {
      extra.push(clean);
      cacheSave("jobTypes", extra, (value) => api.put("doc/job-types", { body: value }));
    }
    return loadJobTypes();
  }
  const current = loadJobTypes();
  if (current.some((item) => item.toLocaleLowerCase("id") === clean.toLocaleLowerCase("id"))) {
    return current;
  }
  const extraRaw = localStorage.getItem(STORAGE_KEY);
  const extra = extraRaw ? (JSON.parse(extraRaw) as string[]) : [];
  extra.push(clean);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(extra));
  return loadJobTypes();
}
