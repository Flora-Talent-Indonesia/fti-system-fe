const cleanFilePart = (value: string) => value.replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim();

/** Nama unduhan satu siswa: "Jenis file - Nama siswa". */
export function studentFileName(kind: string, studentName: string) {
  return `${cleanFilePart(kind) || "File"} - ${cleanFilePart(studentName) || "Siswa"}`;
}

/** Nama unduhan CV: "FTI01001 - CV - Nama". Nomor peserta disertakan bila ada. */
export function cvDownloadName(noPeserta: string, studentName: string) {
  const parts = [cleanFilePart(noPeserta), "CV", cleanFilePart(studentName) || "Siswa"].filter(Boolean);
  return parts.join(" - ");
}

