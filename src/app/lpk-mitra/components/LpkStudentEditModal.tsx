"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Upload, Wand2, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { FormField, FormSelect } from "@/components/cv-form/components/FormControls";
import { NashiAruDuration, NashiAruText } from "@/components/cv-form/components/NashiAruFields";
import { CATATAN_NASHI, displayNashiAruStatus } from "@/lib/cv-catatan";
import { FileRuleTooltip } from "@/components/cv-form/components/FileRuleTooltip";
import StepKeluarga from "@/components/cv-form/components/StepKeluarga";
import StepPendidikan from "@/components/cv-form/components/StepPendidikan";
import StepPekerjaan from "@/components/cv-form/components/StepPekerjaan";
import StepSertifikat from "@/components/cv-form/components/StepSertifikat";
import LpkProgramFields from "@/components/lpk/LpkProgramFields";
import SectionPanel from "@/components/lpk/SectionPanel";
import DocUploadField from "@/components/lpk/DocUploadField";
import { SUPPORTING_DOCS } from "@/lib/supporting-docs";
import { PHOTO_ACCEPT_INPUT, TOOLTIP_PHOTO_UPLOAD, isAllowedPhotoUpload } from "@/components/cv-form/file-upload-rules";
import { lpkStudentToCvData } from "@/lib/cv-to-lpk-student";
import { validateSertifikatRows } from "@/lib/cv-form-validation";
import { toKatakana } from "@/lib/katakana-master";
import { FTI_ANGKATAN_OPTIONS } from "@/data/dummy-fti-students";
import { kelasFilterOptions } from "@/lib/catalog-options";
import { lembagaLabel } from "@/lib/placement";
import { seedJobsIfEmpty } from "@/lib/job-storage";
import type { Job } from "@/types";
import type { LpkStudentRecord } from "@/types/lpk-student";

const TABS = [
  { id: "biodata", label: "Profil & Kontak", icon: "👤" },
  { id: "tujuan", label: "Tujuan & Info Tambahan", icon: "📝" },
  { id: "keluarga", label: "Keluarga", icon: "👨‍👩‍👧" },
  { id: "pendidikan", label: "Pendidikan", icon: "🎓" },
  { id: "pekerjaan", label: "Pekerjaan", icon: "💼" },
  { id: "sertifikat", label: "Sertifikat", icon: "🏆" },
  { id: "dokumen", label: "Dokumen & MCU", icon: "📎" },
  { id: "program", label: "Program & Jadwal", icon: "📅" },
  { id: "pindahkan", label: "Pindahkan", icon: "↗" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const GENDER = [
  { value: "L", label: "男 / Laki-laki" },
  { value: "P", label: "女 / Perempuan" },
];
const YA_TIDAK = [
  { value: "Ya", label: "はい / Ya" },
  { value: "Tidak", label: "いいえ / Tidak" },
];
const ADA_TIDAK = [
  { value: "Ada", label: "あり / Ada" },
  { value: "Tidak Ada", label: "無し / Tidak Ada" },
];

function selectOptions(values: readonly string[], current: string) {
  const list = current && !values.includes(current) ? [current, ...values] : [...values];
  return list.map((value) => ({ value, label: value }));
}

function MatchingNotes({ studentId }: { studentId: string }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
    setJobs(seedJobsIfEmpty().filter((job) => job.assignedStudentIds?.includes(studentId)));
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, [studentId]);
  if (jobs.length === 0) {
    return <p className="mt-1 text-sm text-slate-500">Belum di-assign ke job.</p>;
  }
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {jobs.map((job) => (
        <li key={job.id} className="border border-slate-200 px-3 py-2">
          <p>{job.title}</p>
          <p className="text-slate-500">Mensetsu: {job.tanggalMansetsu || "—"}</p>
          <p>Hasil: {job.mensetsuResults?.[studentId] || "belum"}</p>
        </li>
      ))}
    </ul>
  );
}

export default function LpkStudentEditModal({
  student,
  onClose,
  onSave,
  scheduleEditable = false,
  placementEditable = false,
  interviewerCommentEditable = false,
}: {
  student: LpkStudentRecord;
  onClose: () => void;
  onSave: (s: LpkStudentRecord) => void;
  /** Tanggal pelatihan dan keberangkatan hanya diubah admin FTI. */
  scheduleEditable?: boolean;
  /** Angkatan, kelas, hasil, dan riwayat — diubah dari tabel FTI. */
  placementEditable?: boolean;
  /** Komentar pewawancara hanya diisi FTI. */
  interviewerCommentEditable?: boolean;
}) {
  const [draft, setDraft] = useState(student);
  const [tab, setTab] = useState<TabId>("biodata");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const patch = (p: Partial<LpkStudentRecord>) => setDraft((d) => ({ ...d, ...p }));
  const cv = lpkStudentToCvData(draft);
  const tabs = TABS.filter((item) => {
    if (item.id === "pindahkan" || item.id === "pendidikan" || item.id === "pekerjaan") return placementEditable;
    return true;
  });

  const buildSaved = (source: LpkStudentRecord): LpkStudentRecord => {
    const filledText = (value: unknown) => String(value ?? "").trim().length > 0;
    return {
      ...source,
      keluarga: (source.keluarga ?? []).filter((item) =>
        [item.hubungan, item.nama, item.umur, item.status_pekerjaan].some(filledText),
      ),
      asal_lpk: source.asal_lpk.trim() || student.asal_lpk || "LPK Mitra Sukabumi",
      ...(scheduleEditable
        ? {}
        : {
            tanggal_masuk_pelatihan: student.tanggal_masuk_pelatihan,
            tanggal_kelulusan: student.tanggal_kelulusan,
            perkiraan_masuk_jepang: student.perkiraan_masuk_jepang,
            tanggal_keberangkatan: student.tanggal_keberangkatan,
          }),
    };
  };

  const handleSave = () => {
    const certErrors = validateSertifikatRows(lpkStudentToCvData(draft).sertifikat);
    if (Object.keys(certErrors).length > 0) {
      setTab("sertifikat");
      toast.error("Setiap sertifikat yang diisi wajib dilampiri file PDF.");
      return;
    }
    onSave(buildSaved(draft));
    toast.success("Data siswa disimpan.");
    onClose();
  };

  const assignAlumni = () => {
    const certErrors = validateSertifikatRows(lpkStudentToCvData(draft).sertifikat);
    if (Object.keys(certErrors).length > 0) {
      setTab("sertifikat");
      toast.error("Setiap sertifikat yang diisi wajib dilampiri file PDF.");
      return;
    }
    onSave(buildSaved({ ...draft, assigned_alumni: true }));
    toast.success("Siswa dipindahkan ke Data Alumni. Seluruh data sebelumnya tetap tersimpan.");
    onClose();
  };

  const generateKatakana = () => {
    const r = toKatakana(draft.nama_lengkap.trim());
    if (!r) {
      toast.error("Gagal generate katakana.");
      return;
    }
    patch({ nama_katakana: r });
    toast.success("Katakana di-generate.");
  };

  const onFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isAllowedPhotoUpload(file)) {
      toast.error("Foto hanya JPG, JPEG, atau PNG.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patch({ foto: String(reader.result) });
    reader.readAsDataURL(file);
  };

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-6xl max-h-[92vh] bg-white border border-gray-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/80 flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Edit Siswa</h2>
            <p className="text-sm text-gray-500 mt-0.5">{draft.nama_lengkap || draft.no_peserta}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700">
            <X size={22} />
          </button>
        </div>

        <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto flex-shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-shrink-0 flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider border-b-2 whitespace-nowrap transition-all ${
                tab === t.id
                  ? "border-primary-pink text-primary-pink bg-white font-bold"
                  : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100/80"
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/30">
          {tab === "biodata" && (
            <>
              <SectionPanel title="Foto & Identitas Inti">
                <div className="grid md:grid-cols-[200px_1fr] gap-6">
                  <div>
                    <div className="w-40 h-52 border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center">
                      {draft.foto ? (
                        <img src={draft.foto} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-4xl text-gray-300">👤</span>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-2 w-40">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-primary-pink/30 text-primary-pink hover:bg-primary-pink-light cursor-pointer bg-white rounded-lg">
                        <Upload size={14} />
                        Ubah Foto
                        <input type="file" accept={PHOTO_ACCEPT_INPUT} className="hidden" onChange={onFotoUpload} />
                      </label>
                      <FileRuleTooltip text={TOOLTIP_PHOTO_UPLOAD} />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <FormField label="ID Peserta" value={draft.no_peserta} onChange={(v) => patch({ no_peserta: v })} />
                    <FormField label="NIK" value={draft.nik} onChange={(v) => patch({ nik: v })} autoUppercase={false} />
                    <FormField label="Nama Lengkap" value={draft.nama_lengkap} onChange={(v) => patch({ nama_lengkap: v })} />
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-slate-700">Nama Katakana</span>
                        <button type="button" onClick={generateKatakana} className="text-[10px] font-bold text-primary-pink flex items-center gap-1">
                          <Wand2 size={12} /> Auto
                        </button>
                      </div>
                      <FormField label="" value={draft.nama_katakana} onChange={(v) => patch({ nama_katakana: v })} autoUppercase={false} />
                    </div>
                    <FormField label="Nama Panggilan" value={draft.nama_panggilan} onChange={(v) => patch({ nama_panggilan: v })} autoUppercase={false} />
                    <FormField label="Kewarganegaraan" value={draft.kewarganegaraan} onChange={(v) => patch({ kewarganegaraan: v })} autoUppercase={false} />
                    <FormField label="出身地 / Tempat Lahir" value={draft.tempat_lahir ?? ""} onChange={(v) => patch({ tempat_lahir: v })} />
                    <FormSelect
                      label="利き手 / Tangan Dominan"
                      value={draft.tangan_dominan ?? ""}
                      onChange={(v) => patch({ tangan_dominan: v })}
                      options={[
                        { value: "右", label: "右 / Kanan" },
                        { value: "左", label: "左 / Kiri" },
                      ]}
                    />
                    <FormField label="Tanggal Lahir" type="date" value={draft.tanggal_lahir} onChange={(v) => patch({ tanggal_lahir: v })} />
                    <FormField label="Umur" value={draft.umur} onChange={(v) => patch({ umur: v })} type="number" autoUppercase={false} />
                    <FormSelect label="Jenis Kelamin" value={draft.jenis_kelamin} onChange={(v) => patch({ jenis_kelamin: v })} options={GENDER} />
                    <FormField label="Gol. Darah" value={draft.golongan_darah} onChange={(v) => patch({ golongan_darah: v })} />
                    <FormField label="Status Pernikahan" value={draft.status_pernikahan} onChange={(v) => patch({ status_pernikahan: v })} />
                    <FormField label="Agama" value={draft.agama} onChange={(v) => patch({ agama: v })} autoUppercase={false} />
                  </div>
                </div>
              </SectionPanel>

              <SectionPanel title="Kontak & Alamat">
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField label="Asal (Tempat Lahir)" value={draft.asal} onChange={(v) => patch({ asal: v })} />
                  <FormField label="Kode Pos" value={draft.kode_pos} onChange={(v) => patch({ kode_pos: v })} autoUppercase={false} />
                  <FormField label="Telepon" value={draft.telepon} onChange={(v) => patch({ telepon: v })} type="tel" autoUppercase={false} />
                  <FormField label="Email" value={draft.email} onChange={(v) => patch({ email: v })} type="email" autoUppercase={false} />
                  <FormField label="Kontak Darurat" value={draft.kontak_darurat_nama} onChange={(v) => patch({ kontak_darurat_nama: v })} />
                  <FormField label="Hubungan" value={draft.kontak_darurat_hubungan} onChange={(v) => patch({ kontak_darurat_hubungan: v })} autoUppercase={false} />
                  <FormField label="Telepon Darurat" value={draft.kontak_darurat_telepon} onChange={(v) => patch({ kontak_darurat_telepon: v })} type="tel" autoUppercase={false} />
                  <FormField label="Alamat Lengkap" value={draft.alamat} onChange={(v) => patch({ alamat: v })} type="textarea" className="md:col-span-2" />
                </div>
              </SectionPanel>

              <SectionPanel title="身体・健康 / Medis & Fisik">
                <div className="grid md:grid-cols-3 gap-4">
                  <FormField label="Berat Badan (kg)" value={draft.berat_badan} onChange={(v) => patch({ berat_badan: v })} type="number" autoUppercase={false} />
                  <FormField label="Tinggi Badan (cm)" value={draft.tinggi_badan} onChange={(v) => patch({ tinggi_badan: v })} type="number" autoUppercase={false} />
                  <div />
                  <FormField label="Visus Mata Kiri" value={draft.mata_kiri} onChange={(v) => patch({ mata_kiri: v })} autoUppercase={false} />
                  <FormField label="Kondisi Mata Kiri" value={draft.kondisi_mata_kiri} onChange={(v) => patch({ kondisi_mata_kiri: v })} />
                  <div />
                  <FormField label="Visus Mata Kanan" value={draft.mata_kanan} onChange={(v) => patch({ mata_kanan: v })} autoUppercase={false} />
                  <FormField label="Kondisi Mata Kanan" value={draft.kondisi_mata_kanan} onChange={(v) => patch({ kondisi_mata_kanan: v })} />
                  <div />
                  <FormSelect label="Berkacamata" value={draft.berkacamata} onChange={(v) => patch({ berkacamata: v })} options={YA_TIDAK} />
                  <FormField label="Buta Warna" value={draft.buta_warna} onChange={(v) => patch({ buta_warna: v })} />
                  <div />
                  <FormSelect label="Tato" value={draft.tato} onChange={(v) => patch({ tato: v })} options={ADA_TIDAK} />
                  <FormSelect label="Patah Tulang" value={draft.patah_tulang} onChange={(v) => patch({ patah_tulang: v })} options={ADA_TIDAK} />
                  <FormSelect label="Merokok" value={draft.merokok} onChange={(v) => patch({ merokok: v })} options={YA_TIDAK} />
                  <FormSelect label="飲酒 / Minum Alkohol" value={draft.minum_alkohol ?? ""} onChange={(v) => patch({ minum_alkohol: v })} options={YA_TIDAK} />
                  {draft.merokok === "Ya" && (
                    <FormField label="Frekuensi Merokok" value={draft.frequensi_merokok} onChange={(v) => patch({ frequensi_merokok: v })} autoUppercase={false} />
                  )}
                  <FormField label="Hobi" value={draft.hobi} onChange={(v) => patch({ hobi: v })} className="md:col-span-2" autoUppercase={false} />
                  <FormField label="Tingkatan Pembelajaran" value={draft.tingkatan_pembelajaran} onChange={(v) => patch({ tingkatan_pembelajaran: v })} />
                </div>
              </SectionPanel>

            </>
          )}

          {tab === "tujuan" && (
              <SectionPanel title="履歴書 / Tujuan & Keterangan">
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField label="渡航時期 / Kapan ke luar negeri" value={draft.periode_luar_negeri ?? ""} onChange={(v) => patch({ periode_luar_negeri: v })} type="textarea" autoUppercase={false} />
                  <FormField label="渡航目的 / Tujuan" value={draft.tujuan_luar_negeri ?? ""} onChange={(v) => patch({ tujuan_luar_negeri: v })} type="textarea" autoUppercase={false} />
                  <NashiAruDuration
                    label="特定技能残日数 / Sisa Masa Kerja Tokutei Ginou"
                    status={draft.sisa_hari_tokutei ?? ""}
                    tahun={draft.sisa_tahun ?? ""}
                    bulan={draft.sisa_bulan ?? ""}
                    onStatus={(value) =>
                      patch(
                        value === CATATAN_NASHI
                          ? { sisa_hari_tokutei: value, sisa_tahun: "", sisa_bulan: "" }
                          : { sisa_hari_tokutei: value },
                      )
                    }
                    onTahun={(value) => patch({ sisa_tahun: value })}
                    onBulan={(value) => patch({ sisa_bulan: value })}
                  />
                  <NashiAruText
                    label="Apakah sedang dalam perawatan medis atau mengonsumsi obat tertentu?"
                    detailLabel="Obat atau perawatan"
                    status={displayNashiAruStatus(draft.keterangan_medis_status, draft.keterangan_medis)}
                    detail={
                      displayNashiAruStatus(draft.keterangan_medis_status, draft.keterangan_medis) === CATATAN_NASHI
                        ? ""
                        : (draft.keterangan_medis ?? "")
                    }
                    onStatus={(value) =>
                      patch(
                        value === CATATAN_NASHI
                          ? { keterangan_medis_status: value, keterangan_medis: "" }
                          : {
                              keterangan_medis_status: value,
                              keterangan_medis: draft.keterangan_medis === CATATAN_NASHI ? "" : draft.keterangan_medis,
                            },
                      )
                    }
                    onDetail={(value) => patch({ keterangan_medis_status: "あり", keterangan_medis: value })}
                  />
                  <FormField label="日本での目標 / Tujuan ke Jepang" value={draft.tujuan_ke_jepang ?? ""} onChange={(v) => patch({ tujuan_ke_jepang: v })} type="textarea" rows={5} autoUppercase={false} className="md:col-span-2" />
                  {interviewerCommentEditable ? (
                    <FormField label="コメント / Komentar pewawancara" value={draft.komentar_pewawancara ?? ""} onChange={(v) => patch({ komentar_pewawancara: v })} type="textarea" rows={4} autoUppercase={false} hint="Hanya diisi FTI." className="md:col-span-2" />
                  ) : null}
                </div>
              </SectionPanel>
          )}

          {tab === "keluarga" && (
            <SectionPanel title="Data Orang Tua / Keluarga">
              <StepKeluarga
                items={cv.keluarga}
                onChange={(keluarga) =>
                  patch({
                    keluarga: keluarga.map((k) => ({
                      hubungan: k.hubungan,
                      nama: k.nama_anggota,
                      umur: k.umur,
                      status_pekerjaan: k.pekerjaan,
                    })),
                  })
                }
              />
            </SectionPanel>
          )}

          {tab === "pendidikan" && (
            <SectionPanel title="Riwayat Pendidikan">
              <StepPendidikan
                items={cv.pendidikan}
                onChange={(pendidikan) =>
                  patch({
                    pendidikan: pendidikan.map((item) => ({
                      nama_sekolah: item.nama_sekolah,
                      tingkat_pendidikan: item.tingkat_pendidikan,
                      jurusan: item.jurusan,
                      bulan_masuk: item.bulan_masuk,
                      tahun_masuk: item.tahun_masuk,
                      tanggal_masuk: item.tanggal_masuk,
                      bulan_lulus: item.bulan_lulus,
                      tahun_lulus: item.tahun_lulus,
                      tanggal_lulus: item.tanggal_lulus,
                    })),
                  })
                }
              />
            </SectionPanel>
          )}

          {tab === "pekerjaan" && (
            <SectionPanel title="Riwayat Pekerjaan">
              <StepPekerjaan
                items={cv.pekerjaan}
                onChange={(pekerjaan) =>
                  patch({
                    pekerjaan: pekerjaan.map((item) => ({
                      nama_perusahaan: item.nama_perusahaan,
                      posisi_pekerjaan: item.posisi_pekerjaan,
                      status_pekerjaan: item.status_pekerjaan,
                      jenis_pekerjaan: item.jenis_pekerjaan,
                      deskripsi_pekerjaan: item.deskripsi_pekerjaan,
                      bulan_mulai: item.bulan_mulai,
                      tahun_mulai: item.tahun_mulai,
                      tanggal_mulai: item.tanggal_mulai,
                      bulan_selesai: item.bulan_selesai,
                      tahun_selesai: item.tahun_selesai,
                      tanggal_selesai: item.tanggal_selesai,
                    })),
                  })
                }
              />
            </SectionPanel>
          )}

          {tab === "sertifikat" && (
            <SectionPanel title="Sertifikat & Lisensi">
              <StepSertifikat
                items={cv.sertifikat}
                onChange={(sertifikat) =>
                  patch({
                    sertifikat: sertifikat.map((s) => ({
                      nama_sertifikat: s.nama_sertifikat,
                      status_kelulusan: s.status_kelulusan === "Lulus" ? 1 : 0,
                      score: s.keterangan_skor,
                      bulan_diperoleh: s.bulan_diperoleh,
                      tahun_diperoleh: s.tahun_diperoleh,
                      tanggal_diperoleh: s.tanggal_diperoleh,
                      sertifikat: s.foto_sertifikat,
                    })),
                    sertifikat_dimiliki: sertifikat.map((s) => s.nama_sertifikat).filter(Boolean),
                  })
                }
              />
            </SectionPanel>
          )}

          {tab === "dokumen" && (
            <div className="space-y-6">
              <SectionPanel title="Dokumen Pendukung">
                <p className="text-sm text-gray-500 mb-4">Semua berkas wajib hasil pindai PDF.</p>
                <div className="grid gap-4 md:grid-cols-3">
                  {SUPPORTING_DOCS.map((doc) => (
                    <DocUploadField
                      key={doc.studentKey}
                      label={doc.label}
                      hint={doc.hint}
                      studentName={draft.nama_lengkap}
                      value={String(draft[doc.studentKey] ?? "")}
                      onChange={(v) => patch({ [doc.studentKey]: v })}
                    />
                  ))}
                </div>
              </SectionPanel>
            </div>
          )}

          {tab === "program" && (
            <SectionPanel title="Program & Jadwal">
              {placementEditable && (
                <div className="mb-6 grid gap-4 md:grid-cols-2">
                  <FormSelect
                    label="Angkatan"
                    value={draft.angkatan}
                    onChange={(v) => patch({ angkatan: v })}
                    options={selectOptions(FTI_ANGKATAN_OPTIONS, draft.angkatan)}
                    placeholder="Pilih angkatan"
                  />
                  <FormSelect
                    label="Kelas"
                    value={draft.kelas}
                    onChange={(v) => patch({ kelas: v })}
                    options={selectOptions(kelasFilterOptions(), draft.kelas)}
                    placeholder="Pilih kelas"
                  />
                  <FormSelect
                    label="Hasil"
                    value={draft.hasil_job}
                    onChange={(v) => patch({ hasil_job: v })}
                    options={[
                      { value: "lulus", label: "Lolos" },
                      { value: "tidak", label: "Tidak lolos" },
                    ]}
                    placeholder="Belum"
                  />
                  <FormField
                    label="Lembaga"
                    value={draft.program ? lembagaLabel(draft.program) : ""}
                    onChange={() => undefined}
                    readOnly
                    autoUppercase={false}
                    placeholder="Mengikuti program"
                    hint="Ikusei Shuro menjadi Kumiai. Tokutei Ginou menjadi TSK."
                  />
                  <FormField
                    label="Nama Kumiai"
                    value={draft.nama_kumiai}
                    onChange={(v) => patch({ nama_kumiai: v })}
                    autoUppercase={false}
                    placeholder="Nama kumiai"
                  />
                  <FormField
                    label="TSK"
                    value={draft.tsk ?? ""}
                    onChange={(v) => patch({ tsk: v })}
                    autoUppercase={false}
                    placeholder="Nama TSK"
                  />
                  <FormField
                    label="Nama Perusahaan"
                    value={draft.nama_perusahaan}
                    onChange={(v) => patch({ nama_perusahaan: v })}
                    autoUppercase={false}
                    placeholder="Nama perusahaan di Jepang"
                    className="md:col-span-2"
                  />
                  <div className="md:col-span-2">
                    <p className="text-sm font-medium text-slate-700">Riwayat matching</p>
                    <MatchingNotes studentId={draft.id} />
                  </div>
                </div>
              )}
              <LpkProgramFields
                program={draft.program}
                onProgram={(v) => patch({ program: v })}
                job={draft.jenis_pekerjaan}
                onJob={(v) => patch({ jenis_pekerjaan: v })}
                asalLpk={draft.asal_lpk || "LPK Mitra Sukabumi"}
                asalEditable={placementEditable}
                onAsalLpk={(v) => patch({ asal_lpk: v })}
                schedule={{
                  tanggal_masuk_pelatihan: draft.tanggal_masuk_pelatihan,
                  tanggal_kelulusan: draft.tanggal_kelulusan,
                  perkiraan_masuk_jepang: draft.perkiraan_masuk_jepang,
                  tanggal_keberangkatan: draft.tanggal_keberangkatan,
                }}
                onSchedule={(next) => patch(next)}
                scheduleEditable={scheduleEditable}
              />
            </SectionPanel>
          )}

          {tab === "pindahkan" && (
            <SectionPanel title="Pindahkan ke Alumni">
              <p className="text-sm leading-relaxed text-gray-600">
                Siswa pindah dari daftar Data Siswa FTI ke Data Alumni. Nama, kontak, keluarga, sertifikat, dokumen, program, dan jadwal yang sudah ada tetap tersimpan. Tabel alumni menampilkan kolom tracking saja, dan setiap kolom itu bisa diubah lewat tombol Edit.
              </p>
              <button
                type="button"
                onClick={assignAlumni}
                disabled={draft.assigned_alumni === true}
                className="mt-4 inline-flex items-center border border-[#fc809f] bg-[#fc809f] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#e56f8d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Assign to Alumni
              </button>
              {draft.assigned_alumni ? (
                <p className="mt-3 text-sm text-gray-500">Siswa ini sudah ada di Data Alumni.</p>
              ) : null}
            </SectionPanel>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3 flex-shrink-0">
          <button type="button" onClick={onClose} className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider border border-gray-300 text-gray-600 hover:bg-gray-50">
            Batal
          </button>
          <button type="button" onClick={handleSave} className="btn-primary">
            Simpan
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
