"use client";

import { useEffect, useMemo, useState } from "react";
import { FileUp, X } from "lucide-react";
import { toast } from "react-hot-toast";
import SearchField from "@/components/SearchField";
import { seedLpkAccountsIfEmpty } from "@/lib/lpk-account-storage";
import type { LpkMitraAccount } from "@/types/lpk-account";

export type JobFormData = {
  title: string;
  description: string;
  descriptionVisibleToLpk: boolean;
  company: string;
  pengirim: string;
  deadlineDokumen: string;
  tanggalMansetsu: string;
  kuota: number | null;
  kyujinPdf: string;
  visibleLpkIds: string[];
};

type Props = {
  title: string;
  initial?: Partial<JobFormData>;
  onClose: () => void;
  onSave: (data: JobFormData) => void;
  submitLabel?: string;
};

const LPK_PREVIEW = 6;

export default function JobFormModal({
  title,
  initial,
  onClose,
  onSave,
  submitLabel = "Simpan",
}: Props) {
  const [accounts, setAccounts] = useState<LpkMitraAccount[]>([]);
  const [pdfName, setPdfName] = useState(initial?.kyujinPdf ?? "");
  const [lpkQuery, setLpkQuery] = useState("");
  const [showAllLpk, setShowAllLpk] = useState(false);
  const [selectedLpkIds, setSelectedLpkIds] = useState<string[]>(initial?.visibleLpkIds ?? []);
  const [descriptionVisible, setDescriptionVisible] = useState(initial?.descriptionVisibleToLpk !== false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setAccounts(seedLpkAccountsIfEmpty());
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filteredAccounts = useMemo(() => {
    const query = lpkQuery.trim().toLowerCase();
    if (!query) return accounts;
    return accounts.filter((account) => account.name.toLowerCase().includes(query));
  }, [accounts, lpkQuery]);

  const visibleAccounts = showAllLpk ? filteredAccounts : filteredAccounts.slice(0, LPK_PREVIEW);
  const hiddenCount = Math.max(0, filteredAccounts.length - visibleAccounts.length);

  const toggleLpk = (id: string) => {
    setSelectedLpkIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const kuotaRaw = String(fd.get("kuota") || "").trim();
    onSave({
      title: String(fd.get("title") || "").trim(),
      description: String(fd.get("description") || "").trim(),
      descriptionVisibleToLpk: descriptionVisible,
      company: String(fd.get("company") || "").trim(),
      pengirim: String(fd.get("pengirim") || "").trim(),
      deadlineDokumen: String(fd.get("deadlineDokumen") || ""),
      tanggalMansetsu: String(fd.get("tanggalMansetsu") || ""),
      kuota: kuotaRaw ? parseInt(kuotaRaw, 10) : null,
      kyujinPdf: pdfName,
      visibleLpkIds: selectedLpkIds,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div className="relative z-10 flex max-h-[92vh] w-[min(680px,94vw)] flex-col border border-gray-300 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} className="border border-gray-300 p-2 text-gray-500 hover:text-gray-900" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-x-4 gap-y-3 overflow-y-auto p-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Job Title *</label>
            <input name="title" required defaultValue={initial?.title ?? ""} className="input-field" placeholder="Contoh: Kaigo" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Perusahaan</label>
            <input name="company" defaultValue={initial?.company ?? ""} className="input-field" placeholder="Nama kaisha" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Nama Pengirim</label>
            <input name="pengirim" defaultValue={initial?.pengirim ?? ""} className="input-field" placeholder="Kumiai untuk Magang, TSK untuk TG" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Kuota *</label>
            <input name="kuota" required inputMode="numeric" defaultValue={initial?.kuota ?? ""} className="input-field" placeholder="0" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Deadline Dokumen *</label>
            <input name="deadlineDokumen" type="date" required defaultValue={initial?.deadlineDokumen ?? ""} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Tgl Mansetsu *</label>
            <input name="tanggalMansetsu" type="date" required defaultValue={initial?.tanggalMansetsu ?? ""} className="input-field" />
          </div>
          <div className="col-span-2">
            <div className="mb-1 flex items-center justify-between gap-3">
              <label className="block text-sm font-medium text-gray-700">Description *</label>
              <label className="inline-flex items-center gap-2 text-xs text-gray-600">
                <input
                  type="checkbox"
                  checked={descriptionVisible}
                  onChange={(e) => setDescriptionVisible(e.target.checked)}
                />
                Tampilkan deskripsi di LPK mitra
              </label>
            </div>
            <textarea
              name="description"
              required
              rows={2}
              defaultValue={initial?.description ?? ""}
              className="input-field resize-none"
              placeholder="Deskripsi singkat job..."
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-sm font-medium text-gray-700">PDF Kyujin</label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-3 hover:border-primary-pink hover:bg-primary-pink-light/40">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary-pink border border-gray-200">
                <FileUp size={18} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-gray-800">
                  {pdfName ? "Ganti file PDF" : "Unggah file PDF"}
                </span>
                <span className="block truncate text-xs text-gray-500">
                  {pdfName || "Klik di sini untuk memilih PDF kyujin"}
                </span>
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
                  if (!isPdf) {
                    toast.error("PDF Kyujin harus berupa file PDF.");
                    e.target.value = "";
                    return;
                  }
                  setPdfName(file.name);
                }}
              />
            </label>
          </div>
          <fieldset className="col-span-2">
            <legend className="mb-1 text-sm font-medium text-gray-700">Tampil di LPK</legend>
            <SearchField
              variant="box"
              value={lpkQuery}
              onChange={(value) => {
                setLpkQuery(value);
                setShowAllLpk(false);
              }}
              placeholder="Cari LPK mitra"
              className="mb-2 w-full"
            />
            {visibleAccounts.length === 0 ? (
              <p className="text-sm text-gray-500">LPK tidak ditemukan.</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {visibleAccounts.map((account) => (
                  <label key={account.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedLpkIds.includes(account.id)}
                      onChange={() => toggleLpk(account.id)}
                    />
                    {account.name}
                  </label>
                ))}
              </div>
            )}
            {filteredAccounts.length > LPK_PREVIEW ? (
              <button
                type="button"
                onClick={() => setShowAllLpk((open) => !open)}
                className="mt-2 text-sm font-medium text-primary-pink hover:underline"
              >
                {showAllLpk ? "Tampilkan lebih sedikit" : `Lihat semua (${filteredAccounts.length})`}
              </button>
            ) : null}
            {hiddenCount > 0 && !showAllLpk ? (
              <p className="mt-1 text-xs text-gray-500">{hiddenCount} LPK lain disembunyikan.</p>
            ) : null}
          </fieldset>
          <div className="col-span-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="border border-gray-300 px-4 py-2 text-sm">
              Batal
            </button>
            <button type="submit" className="bg-primary-pink px-4 py-2 text-sm font-medium text-white hover:bg-primary-pink-hover">
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
