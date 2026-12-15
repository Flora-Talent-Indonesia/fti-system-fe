import { FTI_KELAS_OPTIONS } from "@/data/dummy-fti-students";
import { LPK_PARTNERS } from "@/data/mock";
import { isApiMode } from "@/lib/api/config";
import { loadKelasList } from "@/lib/fti-kelas-storage";
import { loadLpkAccounts } from "@/lib/lpk-account-storage";

export type NamedOption = { id: string; name: string };

/** Nama kelas untuk filter. Mode demo memakai contoh. Mode API memakai kelas yang tersimpan. */
export function kelasFilterOptions(): string[] {
  if (!isApiMode()) return [...FTI_KELAS_OPTIONS];
  const names = loadKelasList()
    .filter((kelas) => Number(kelas.is_active) === 1 && kelas.nama_kelas.trim())
    .map((kelas) => kelas.nama_kelas.trim());
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, "id"));
}

/** Nama LPK untuk filter. Mode demo memakai contoh. Mode API memakai LPK Mitra yang tersimpan. */
export function lpkFilterOptions(): NamedOption[] {
  if (!isApiMode()) return LPK_PARTNERS.map((partner) => ({ id: partner.id, name: partner.name }));
  const seen = new Set<string>();
  const options: NamedOption[] = [];
  for (const account of loadLpkAccounts()) {
    const name = account.name.trim();
    const key = name.toLocaleLowerCase("id");
    if (!name || seen.has(key)) continue;
    seen.add(key);
    options.push({ id: account.id || name, name });
  }
  return options.sort((a, b) => a.name.localeCompare(b.name, "id"));
}
