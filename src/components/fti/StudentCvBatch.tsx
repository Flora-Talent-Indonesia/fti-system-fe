"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { exportCvBatchPdf } from "@/lib/export-cv-pdf";
import type { LpkStudentRecord } from "@/types/lpk-student";

export const FILE_BTN =
  "inline-flex items-center border border-gray-300 bg-white px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-gray-700 hover:border-gray-500 hover:bg-gray-50";

export default function StudentCvBatch({
  students,
  onDone,
}: {
  students: LpkStudentRecord[];
  onDone: () => void;
}) {
  const started = useRef(false);
  const [busy, setBusy] = useState(students.length <= 1);

  const run = (format: "merged" | "zip") => {
    if (started.current) return;
    started.current = true;
    setBusy(true);
    void exportCvBatchPdf(students, format).finally(onDone);
  };

  useEffect(() => {
    if (students.length > 1 || started.current) return;
    started.current = true;
    void exportCvBatchPdf(students, "merged").finally(onDone);
  }, [students, onDone]);

  if (students.length > 1 && !busy) {
    return createPortal(
      <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-md border border-gray-200 bg-white p-6 shadow-2xl">
          <h2 className="text-lg font-bold text-gray-900">Unduh {students.length} CV</h2>
          <p className="mt-2 text-sm text-gray-600">Pilih bentuk file PDF yang akan diunduh.</p>
          <div className="mt-5 grid gap-2">
            <button
              type="button"
              onClick={() => run("merged")}
              className="border border-emerald-600 bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Satu PDF gabungan
            </button>
            <button
              type="button"
              onClick={() => run("zip")}
              className="border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
            >
              ZIP, satu PDF per siswa
            </button>
            <button
              type="button"
              onClick={onDone}
              className="px-4 py-2 text-sm text-gray-500 hover:text-gray-800"
            >
              Batal
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/40 p-4">
      <div className="border border-gray-200 bg-white px-6 py-5 text-sm font-medium text-gray-800 shadow-xl">
        Menyusun PDF CV...
      </div>
    </div>,
    document.body,
  );
}
