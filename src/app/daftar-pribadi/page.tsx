"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FileText, LogOut, Settings, Target, UserRound } from "lucide-react";
import LpkHubCard from "@/components/lpk/LpkHubCard";
import { LogoutLink } from "@/components/LogoutLink";
import { useLiveClock } from "@/hooks/use-live-clock";
import { formatJapaneseDateTime } from "@/lib/format-japanese-datetime";
import { getDaftarPribadiDisplayName, isDaftarPribadiCvFilled } from "@/lib/daftar-pribadi-storage";

export default function DaftarPribadiPage() {
  const now = useLiveClock();
  const [userLabel, setUserLabel] = useState("Siswa");
  const [hasCv, setHasCv] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setUserLabel(getDaftarPribadiDisplayName());
    setHasCv(isDaftarPribadiCvFilled());
  
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fdf8fa] p-6 font-sans text-matte-black md:p-12">
      <div className="fti-pattern pointer-events-none fixed inset-0 z-0 opacity-[0.04]" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="flex flex-col gap-6 border-b border-[#e5e7eb] pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-primary-pink/25 bg-white p-2">
                <Image
                  src="/logo/logo-fti.png"
                  alt="FTI"
                  width={48}
                  height={48}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h1 className="font-[family-name:var(--font-montserrat)] text-2xl font-bold uppercase tracking-wide text-matte-black md:text-3xl">
                  Daftar Pribadi
                </h1>
                <p className="mt-2 text-sm text-text-gray">
                  ようこそ <span className="font-medium text-matte-black">{userLabel}</span>
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-text-gray">
                Tanggal & waktu (WIB)
              </p>
              <p className="text-sm font-medium text-matte-black">
                {now ? formatJapaneseDateTime(now) : "—"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start">
            <Link
              href="/daftar-pribadi/ganti-password"
              className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-600 transition-colors hover:border-primary-pink/40 hover:bg-primary-pink-light"
              title="Ganti password"
            >
              <Settings size={15} strokeWidth={1.5} />
              Ganti Password
            </Link>
            <LogoutLink
              href="/"
              className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-xs font-medium uppercase tracking-wide text-gray-600 transition-colors hover:border-red-800 hover:bg-red-800 hover:text-white"
            >
              <LogOut size={15} />
              Keluar
            </LogoutLink>
          </div>
        </header>

        {!hasCv ? (
          <div className="mb-2 mt-8 flex items-start gap-3 border border-primary-pink/25 bg-primary-pink-light px-4 py-3 text-sm text-[#be185d]">
            <span className="font-semibold">Belum ada CV:</span>
            <span>Lengkapi form CV terlebih dahulu agar profil Anda dapat ditampilkan.</span>
          </div>
        ) : null}

        <div className="mt-8 grid max-w-6xl grid-cols-1 gap-6 md:mt-12 md:grid-cols-3 md:gap-8">
          <LpkHubCard
            href="/daftar-pribadi/cv-form"
            icon={FileText}
            title="CV"
            titleJa="履歴書"
            cta={hasCv ? "Lihat CV" : "Isi CV"}
          />
          <LpkHubCard
            href="/daftar-pribadi/profil"
            icon={UserRound}
            title="Profil"
            titleJa="プロフィール"
            cta="Lihat profil"
          />
          <LpkHubCard
            href="/daftar-pribadi/tujuan"
            icon={Target}
            title="Tujuan ke Jepang"
            titleJa="日本での目標"
            cta="Edit tujuan dan info tambahan"
          />
        </div>
      </div>
    </main>
  );
}
