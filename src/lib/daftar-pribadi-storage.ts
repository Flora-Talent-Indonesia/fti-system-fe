import { api } from "@/lib/api/client";
import { getAuthUser } from "@/lib/api/auth-session";
import { isApiMode } from "@/lib/api/config";
import { cacheGet, cacheSave } from "@/lib/api/remote-cache";
import type { CVData } from "@/components/cv-form/types";
import { defaultCVData } from "@/components/cv-form/defaults";

const CV_KEY = "flora_daftar_pribadi_cv_v1";

export function mergeCvData(partial: Partial<CVData> | null | undefined): CVData {
  if (!partial) return { ...defaultCVData };
  return {
    ...defaultCVData,
    ...partial,
    meta: { ...defaultCVData.meta, ...partial.meta },
    dokumen: { ...defaultCVData.dokumen, ...partial.dokumen },
    informasi_dasar: { ...defaultCVData.informasi_dasar, ...partial.informasi_dasar },
    fisik_kesehatan: { ...defaultCVData.fisik_kesehatan, ...partial.fisik_kesehatan },
    pendidikan: partial.pendidikan ?? defaultCVData.pendidikan,
    pekerjaan: partial.pekerjaan ?? defaultCVData.pekerjaan,
    sertifikat: partial.sertifikat ?? defaultCVData.sertifikat,
    keluarga: partial.keluarga ?? defaultCVData.keluarga,
    catatan: { ...defaultCVData.catatan, ...partial.catatan },
    program: partial.program ?? defaultCVData.program,
    submitted: partial.submitted === true,
  };
}

export function loadDaftarPribadiCv(): CVData | null {
  if (isApiMode()) {
    const cached = cacheGet<Partial<CVData> | null>("cv");
    return cached ? mergeCvData(cached) : null;
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CV_KEY);
    if (!raw) return null;
    return mergeCvData(JSON.parse(raw) as Partial<CVData>);
  } catch {
    return null;
  }
}

export function saveDaftarPribadiCv(data: CVData) {
  if (isApiMode()) {
    cacheSave("cv", data, (value) => api.put("doc/cv", { body: value }));
    return;
  }
  if (typeof window === "undefined") return;
  localStorage.setItem(CV_KEY, JSON.stringify(data));
}

export function hasDaftarPribadiCv(): boolean {
  if (isApiMode()) return cacheGet("cv") != null;
  if (typeof window === "undefined") return false;
  return Boolean(localStorage.getItem(CV_KEY));
}

/** CV sudah diisi: ada nama dan program, atau sudah ditandai tersimpan. Draft kosong masih boleh dilanjutkan. */
export function isDaftarPribadiCvFilled(cv: CVData | null = loadDaftarPribadiCv()): boolean {
  if (!cv) return false;
  if (cv.submitted) return true;
  return Boolean(cv.informasi_dasar.nama_lengkap.trim() && cv.program.trim());
}

export function getDaftarPribadiDisplayName(): string {
  const cv = loadDaftarPribadiCv();
  const fromCv = cv?.informasi_dasar.nama_lengkap.trim() || cv?.informasi_dasar.no_peserta.trim();
  if (fromCv) return fromCv;
  if (isApiMode()) return getAuthUser()?.name || "Siswa";
  return "Siswa";
}
