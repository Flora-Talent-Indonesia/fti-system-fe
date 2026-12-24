import type { CVData } from "@/components/cv-form/types";
import { hubunganToJapanese } from "@/lib/cv-hubungan";
import { formatKeteranganMedis, formatSisaMasa } from "@/lib/cv-catatan";
import { pekerjaanToJapanese, sertifikatCatatan, sertifikatNamaResmi } from "@/lib/cv-referensi";
import { ariNashi, jender, statusNikah } from "@/lib/cv-labels";
import {
  arrangePendidikan,
  formatCvYm,
  formatIsoDateJa,
  isKeluargaFilled,
  isPendidikanFilled,
  isPekerjaanFilled,
  isSertifikatFilled,
  pendidikanGakureki,
} from "@/lib/cv-slots";
import { cvDownloadName } from "@/lib/student-file-name";

export type TypstCvPayload = {
  nomor: string;
  dibuat: string;
  foto: string;
  furigana: string;
  nama: string;
  tanggal_lahir: string;
  umur: string;
  jenis_kelamin: string;
  tempat_lahir: string;
  tangan_dominan: string;
  visus_kanan: string;
  visus_kiri: string;
  tinggi: string;
  berat: string;
  status_nikah: string;
  merokok: string;
  minum: string;
  golongan_darah: string;
  alamat: string;
  hobi: string;
  travel: { periode: string; tujuan: string; sisa: string };
  pendidikan: { masuk: string; lulus: string; sekolah: string; gakureki: string }[];
  pekerjaan: { masuk: string; selesai: string; perusahaan: string; jenis: string; deskripsi: string }[];
  sertifikat: { tanggal: string; nama: string; catatan: string }[];
  keluarga: { hubungan: string; nama: string; umur: string; pekerjaan: string }[];
  tujuan: string;
  medis: string;
  fileName: string;
};

const emptyCatatan = {
  periode_luar_negeri: "",
  tujuan_luar_negeri: "",
  sisa_hari_tokutei: "",
  sisa_tahun: "",
  sisa_bulan: "",
  tujuan_ke_jepang: "",
  komentar_pewawancara: "",
  keterangan_medis_status: "",
  keterangan_medis: "",
};

export async function compressCvPhoto(src: string): Promise<string> {
  const value = (src || "").trim();
  if (!value || typeof document === "undefined") return value;
  try {
    const image = await loadImage(value);
    const maxW = 600;
    const maxH = 800;
    const scale = Math.min(1, maxW / image.width, maxH / image.height);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return value;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return value;
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Foto tidak bisa dibaca"));
    image.src = src;
  });
}

export async function cvDataToTypstPayload(data: CVData, interviewNumber?: string): Promise<TypstCvPayload> {
  const info = data.informasi_dasar;
  const fisik = data.fisik_kesehatan;
  const catatan = data.catatan ?? emptyCatatan;
  const nomor = (interviewNumber || info.no_peserta || "").trim();
  const { slots, overflow } = arrangePendidikan(data.pendidikan);
  const pendidikan = [...slots, ...overflow].filter(isPendidikanFilled).map((row) => ({
    masuk: formatCvYm(row.tahun_masuk, row.bulan_masuk),
    lulus: formatCvYm(row.tahun_lulus, row.bulan_lulus),
    sekolah: row.nama_sekolah,
    gakureki: pendidikanGakureki(row.tingkat_pendidikan, row.jurusan, ""),
  }));
  const pekerjaan = data.pekerjaan.filter(isPekerjaanFilled).map((row) => ({
    masuk: formatCvYm(row.tahun_mulai, row.bulan_mulai),
    selesai: formatCvYm(row.tahun_selesai, row.bulan_selesai),
    perusahaan: row.nama_perusahaan,
    jenis: pekerjaanToJapanese(row.jenis_pekerjaan || row.posisi_pekerjaan),
    deskripsi: row.deskripsi_pekerjaan,
  }));
  const sertifikat = data.sertifikat.filter(isSertifikatFilled).map((row) => ({
    tanggal: formatCvYm(row.tahun_diperoleh, row.bulan_diperoleh),
    nama: sertifikatNamaResmi(row.nama_sertifikat),
    catatan: sertifikatCatatan(row.nama_sertifikat, row.keterangan_skor),
  }));
  const keluarga = data.keluarga.filter(isKeluargaFilled).map((row) => ({
    hubungan: row.hubungan ? hubunganToJapanese(row.hubungan) : "",
    nama: row.nama_anggota,
    umur: row.umur ? `${row.umur}歳` : "",
    pekerjaan: pekerjaanToJapanese(row.pekerjaan),
  }));

  return {
    nomor,
    dibuat: data.meta.tanggal_pembuatan_cv ? formatIsoDateJa(data.meta.tanggal_pembuatan_cv) : "",
    foto: await compressCvPhoto(data.meta.foto),
    furigana: info.nama_katakana,
    nama: info.nama_lengkap,
    tanggal_lahir: formatIsoDateJa(info.tanggal_lahir),
    umur: info.umur ? `${info.umur}歳` : "",
    jenis_kelamin: jender(info.jenis_kelamin),
    tempat_lahir: info.tempat_lahir,
    tangan_dominan: info.tangan_dominan,
    visus_kanan: fisik.visus_mata_kanan,
    visus_kiri: fisik.visus_mata_kiri,
    tinggi: fisik.tinggi_badan ? `${fisik.tinggi_badan} cm` : "",
    berat: fisik.berat_badan ? `${fisik.berat_badan} kg` : "",
    status_nikah: statusNikah(info.status_pernikahan),
    merokok: ariNashi(fisik.merokok),
    minum: ariNashi(fisik.minum_alkohol),
    golongan_darah: info.golongan_darah ? `${info.golongan_darah}型` : "",
    alamat: info.alamat_lengkap,
    hobi: fisik.hobi,
    travel: {
      periode: catatan.periode_luar_negeri,
      tujuan: catatan.tujuan_luar_negeri,
      sisa: formatSisaMasa(catatan),
    },
    pendidikan,
    pekerjaan,
    sertifikat,
    keluarga,
    tujuan: catatan.tujuan_ke_jepang.trim(),
    medis: formatKeteranganMedis(catatan),
    fileName: cvDownloadName(nomor, info.nama_lengkap),
  };
}
