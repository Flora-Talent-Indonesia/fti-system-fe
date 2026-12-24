"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getAuthToken } from "@/lib/api/auth-session";
import { isApiMode } from "@/lib/api/config";
import { hydrateRemote } from "@/lib/api/remote-cache";
import { PageLoading } from "@/components/PageLoading";

type GateState = { kind: "skip" } | { kind: "loading" } | { kind: "ready" } | { kind: "error"; message: string };

/** Mode API: data portal dimuat dulu supaya halaman tidak membaca localStorage kosong. */
export function RemoteDataGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<GateState>(isApiMode() ? { kind: "loading" } : { kind: "skip" });
  const [attempt, setAttempt] = useState(0);
  const readyToken = useRef("");

  useEffect(() => {
    const token = getAuthToken();
    if (!isApiMode() || !token || pathname === "/" || pathname.startsWith("/login")) {
      readyToken.current = "";
      queueMicrotask(() => setState({ kind: "skip" }));
      return;
    }
    if (readyToken.current === token) {
      queueMicrotask(() => setState({ kind: "ready" }));
      return;
    }
    let cancelled = false;
    hydrateRemote()
      .then(() => {
        if (!cancelled) {
          readyToken.current = token;
          setState({ kind: "ready" });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ kind: "error", message: error instanceof Error ? error.message : "Gagal memuat data." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, attempt]);

  if (state.kind === "skip" || state.kind === "ready") return children;
  if (state.kind === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fdf8fa] p-6 font-sans text-matte-black">
        <div className="w-full max-w-md border border-[#e5e7eb] bg-white px-8 py-10 text-center">
          <p className="text-sm leading-relaxed text-gray-600">{state.message}</p>
          <button
            type="button"
            className="btn-primary mt-6 w-full"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      </main>
    );
  }
  return <PageLoading />;
}
