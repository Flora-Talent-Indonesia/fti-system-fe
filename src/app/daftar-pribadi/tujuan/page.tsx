"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "react-hot-toast";
import { PageLoading } from "@/components/PageLoading";
import { FormField } from "@/components/cv-form/components/FormControls";
import { NashiAruText } from "@/components/cv-form/components/NashiAruFields";
import { defaultCVData, emptyCatatan } from "@/components/cv-form/defaults";
import type { CVData } from "@/components/cv-form/types";
import { CATATAN_NASHI, displayNashiAruStatus } from "@/lib/cv-catatan";
import { loadDaftarPribadiCv, mergeCvData, saveDaftarPribadiCv } from "@/lib/daftar-pribadi-storage";
import { upsertFtiDataSiswaFromCv } from "@/lib/fti-data-siswa-storage";

export default function DaftarPribadiTujuanPage() {
  const [cv, setCv] = useState<CVData | null>(null);
  const [ready, setReady] = useState(false);
  const [tujuan, setTujuan] = useState("");
  const [medisStatus, setMedisStatus] = useState("");
  const [medis, setMedis] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
    const saved = loadDaftarPribadiCv();
    const data = saved ? mergeCvData(saved) : mergeCvData(defaultCVData);
    const catatan = data.catatan ?? emptyCatatan();
    setCv(data);
    setTujuan(catatan.tujuan_ke_jepang ?? "");
    setMedisStatus(displayNashiAruStatus(catatan.keterangan_medis_status, catatan.keterangan_medis));
    setMedis(catatan.keterangan_medis === CATATAN_NASHI ? "" : (catatan.keterangan_medis ?? ""));
    setReady(true);
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const save = () => {
    if (!cv) return;
    const status = medisStatus === CATATAN_NASHI || medisStatus === "あり" ? medisStatus : "";
    const next = mergeCvData({
      ...cv,
      catatan: {
        ...(cv.catatan ?? emptyCatatan()),
        tujuan_ke_jepang: tujuan.trim(),
        keterangan_medis_status: status,
        keterangan_medis: status === "あり" ? medis.trim() : status === CATATAN_NASHI ? CATATAN_NASHI : "",
      },
      submitted: cv.submitted === true,
    });
    saveDaftarPribadiCv(next);
    upsertFtiDataSiswaFromCv(next, next.program ? { program: next.program } : undefined);
    setCv(next);
    toast.success("Tujuan dan info tambahan disimpan.");
  };

  if (!ready) return <PageLoading label="Membuka tujuan ke Jepang" />;

  return (
    <main className="min-h-screen bg-[#fdf8fa] p-6 font-sans text-matte-black md:p-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/daftar-pribadi"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-primary-pink hover:text-[#be185d]"
        >
          <ArrowLeft size={14} />
          Kembali ke dashboard
        </Link>
        <h1 className="mt-4 font-[family-name:var(--font-montserrat)] text-2xl font-bold uppercase tracking-wide text-matte-black">
          Tujuan dan info tambahan
        </h1>
        <p className="mt-2 text-sm text-text-gray">
          Ubah tujuan ke Jepang dan keterangan tambahan. Isi CV lainnya tetap terkunci.
        </p>

        <div className="mt-8 space-y-6 border border-gray-200 bg-white p-6">
          <FormField
            id="field-tujuan-jepang"
            label="日本での目標 / Tujuan ke Jepang"
            value={tujuan}
            onChange={setTujuan}
            type="textarea"
            rows={6}
            autoUppercase={false}
            placeholder="Tuliskan alasan ingin bekerja di Jepang dan di bidang ini."
          />
          <NashiAruText
            label="追加情報 / Apakah sedang dalam perawatan medis atau mengonsumsi obat tertentu?"
            detailLabel="Obat atau perawatan"
            status={medisStatus}
            detail={medisStatus === CATATAN_NASHI ? "" : medis}
            onStatus={(value) => {
              setMedisStatus(value);
              if (value === CATATAN_NASHI) setMedis("");
            }}
            onDetail={(value) => {
              setMedisStatus("あり");
              setMedis(value);
            }}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={save}
              className="bg-primary-pink px-4 py-2 text-sm font-medium text-white hover:bg-primary-pink-hover"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
