"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CVData } from "../types";
import { cvDataToTypstPayload } from "@/lib/cv-to-typst-payload";
import { fetchCvPdfBlob, type CvPdfFile } from "@/lib/export-cv-pdf";

type Props = {
  data: CVData;
  fixedScale?: number;
  className?: string;
  allowDownload?: boolean;
  debounceMs?: number;
  onPdfReady?: (file: CvPdfFile | null) => void;
};

const PAGE_WIDTH = 794;

async function loadPdf(blob: Blob) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const data = new Uint8Array(await blob.arrayBuffer());
  const loading = pdfjs.getDocument({ data });
  const pdf = await loading.promise;
  return { loading, pdf };
}

export default function CvPreviewPanel({
  data,
  fixedScale,
  className = "",
  allowDownload = false,
  debounceMs = 0,
  onPdfReady,
}: Props) {
  const [viewportWidth, setViewportWidth] = useState(1200);
  const [pageCount, setPageCount] = useState(0);
  const [compiling, setCompiling] = useState(true);
  const [error, setError] = useState("");
  const [pdfEpoch, setPdfEpoch] = useState(0);
  const requestRef = useRef(0);
  const readyRef = useRef(onPdfReady);
  const firstLoad = useRef(true);
  const blobRef = useRef<Blob | null>(null);
  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);
  const renderedPages = useRef<HTMLCanvasElement[]>([]);
  const dataKey = useMemo(() => JSON.stringify(data), [data]);

  const paintPages = () => {
    renderedPages.current.forEach((source, index) => {
      const canvas = canvasRefs.current[index];
      if (!canvas) return;
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.style.width = source.style.width;
      canvas.style.height = source.style.height;
      const context = canvas.getContext("2d");
      context?.drawImage(source, 0, 0);
    });
  };

  useEffect(() => {
    readyRef.current = onPdfReady;
  }, [onPdfReady]);

  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    const frame = window.requestAnimationFrame(update);
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
    };
  }, []);

  const fitScale =
    fixedScale ?? Math.min(Math.max((viewportWidth - 64) / PAGE_WIDTH, 0.25), 1);

  useEffect(() => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const delay = firstLoad.current ? 0 : debounceMs;
    firstLoad.current = false;

    const timer = window.setTimeout(() => {
      setCompiling(true);
      setError("");
      void (async () => {
        try {
          const payload = await cvDataToTypstPayload(JSON.parse(dataKey) as CVData);
          if (requestRef.current !== requestId) return;
          const file = await fetchCvPdfBlob(payload, true);
          if (requestRef.current !== requestId) return;
          blobRef.current = file.blob;
          readyRef.current?.(file);
          setPdfEpoch((value) => value + 1);
        } catch (err) {
          if (requestRef.current !== requestId) return;
          readyRef.current?.(null);
          setError(err instanceof Error ? err.message : "Preview PDF gagal dibuat.");
        } finally {
          if (requestRef.current === requestId) setCompiling(false);
        }
      })();
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [dataKey, debounceMs]);

  useEffect(() => {
    const blob = blobRef.current;
    if (!blob) return;
    let cancelled = false;
    void (async () => {
      const { loading, pdf } = await loadPdf(blob);
      if (cancelled) {
        await loading.destroy();
        return;
      }
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const nextPages: HTMLCanvasElement[] = [];
      for (let index = 1; index <= pdf.numPages; index += 1) {
        if (cancelled) break;
        const page = await pdf.getPage(index);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (PAGE_WIDTH * fitScale * pixelRatio) / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${canvas.width / pixelRatio}px`;
        canvas.style.height = `${canvas.height / pixelRatio}px`;
        const context = canvas.getContext("2d");
        if (!context) continue;
        await page.render({ canvasContext: context, canvas, viewport }).promise;
        page.cleanup();
        nextPages.push(canvas);
      }
      await loading.destroy();
      if (cancelled) return;
      renderedPages.current = nextPages;
      setPageCount(nextPages.length);
      for (let attempt = 0; attempt < 30; attempt += 1) {
        paintPages();
        if (canvasRefs.current.filter(Boolean).length >= nextPages.length) break;
        await new Promise((resolve) => window.requestAnimationFrame(resolve));
      }
      paintPages();
    })().catch((err: unknown) => {
      if (!cancelled) setError(err instanceof Error ? err.message : "Preview PDF gagal ditampilkan.");
    });
    return () => {
      cancelled = true;
    };
  }, [fitScale, pdfEpoch]);

  useEffect(() => {
    return () => {
      requestRef.current += 1;
      blobRef.current = null;
      renderedPages.current = [];
      readyRef.current?.(null);
    };
  }, []);

  return (
    <div
      className={`relative overflow-auto bg-[#d1d5db] ${allowDownload ? "" : "select-none"} ${className}`}
      onContextMenu={allowDownload ? undefined : (event) => event.preventDefault()}
      onDragStart={allowDownload ? undefined : (event) => event.preventDefault()}
    >
      {compiling ? (
        <div className="pointer-events-none sticky top-0 z-10 flex justify-center px-3 pt-3">
          <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-gray-600 shadow-sm">
            Menyusun preview PDF…
          </span>
        </div>
      ) : null}
      {error && pageCount === 0 ? (
        <div className="flex min-h-[240px] items-center justify-center px-6 text-center text-sm text-red-700">
          {error}
        </div>
      ) : null}
      <div className="flex min-h-full flex-col items-center gap-4 p-4">
        {Array.from({ length: pageCount }, (_, index) => (
          <canvas
            key={index}
            ref={(node) => {
              canvasRefs.current[index] = node;
              if (node) paintPages();
            }}
            aria-label={`Halaman CV ${index + 1}`}
            className="bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]"
          />
        ))}
      </div>
    </div>
  );
}
