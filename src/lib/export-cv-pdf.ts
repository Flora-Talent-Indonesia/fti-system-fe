"use client";

import { toast } from "react-hot-toast";
import type { CVData } from "@/components/cv-form/types";
import { apiBinary } from "@/lib/api/client";
import { cvDataToTypstPayload, type TypstCvPayload } from "@/lib/cv-to-typst-payload";
import { lpkStudentToCvData } from "@/lib/cv-to-lpk-student";
import type { LpkStudentRecord } from "@/types/lpk-student";

export type CvPdfFile = { blob: Blob; fileName: string };

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".pdf") || fileName.endsWith(".zip") ? fileName : `${fileName}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function fetchCvPdfBlob(payload: TypstCvPayload, inline = false): Promise<CvPdfFile> {
  const path = inline ? "doc/cv-pdf?disposition=inline" : "doc/cv-pdf";
  return apiBinary(path, payload, `${payload.fileName || "CV"}.pdf`);
}

export async function exportCvPdf(data: CVData, interviewNumber?: string) {
  try {
    const payload = await cvDataToTypstPayload(data, interviewNumber);
    const file = await fetchCvPdfBlob(payload);
    downloadBlob(file.blob, file.fileName);
    toast.success("PDF CV terunduh.");
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "PDF CV gagal dibuat.");
    return false;
  }
}

export async function exportStudentCvPdf(student: LpkStudentRecord) {
  return exportCvPdf(lpkStudentToCvData(student));
}

export async function exportCvBatchPdf(
  students: LpkStudentRecord[],
  format: "merged" | "zip" = "merged",
) {
  if (!students.length) return false;
  try {
    const candidates = await Promise.all(students.map((student) => cvDataToTypstPayload(lpkStudentToCvData(student))));
    const fileName = students.length === 1 ? candidates[0].fileName : `CV - ${students.length} siswa`;
    if (students.length === 1) {
      const file = await fetchCvPdfBlob(candidates[0]);
      downloadBlob(file.blob, file.fileName);
    } else {
      const file = await apiBinary(
        "doc/cv-pdf/batch",
        { format, fileName: format === "zip" ? "CV-Batch" : fileName, candidates },
        format === "zip" ? "CV-Batch.zip" : `${fileName}.pdf`,
      );
      downloadBlob(file.blob, file.fileName);
    }
    toast.success(students.length === 1 ? "PDF CV terunduh." : `${students.length} CV terunduh.`);
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Export CV gagal.");
    return false;
  }
}
