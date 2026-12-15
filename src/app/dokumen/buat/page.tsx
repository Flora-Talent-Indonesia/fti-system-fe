import { Suspense } from "react";
import { PageLoading } from "@/components/PageLoading";
import { BuatDokumenEditor } from "./editor";

export default function BuatDokumenPage() {
  return (
    <Suspense fallback={<PageLoading label="Membuka dokumen" />}>
      <BuatDokumenEditor />
    </Suspense>
  );
}
