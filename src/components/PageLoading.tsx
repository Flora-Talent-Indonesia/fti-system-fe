type Props = {
  label?: string;
  variant?: "screen" | "panel";
};

export function LoadingMark({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} aria-hidden>
      <span className="absolute inset-0 rounded-full border-2 border-primary-pink/20" />
      <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-primary-pink" />
      <span className="h-[18%] w-[18%] min-h-1.5 min-w-1.5 rounded-full bg-primary-pink" />
    </span>
  );
}

/** Tanda tunggu saat halaman atau daftar sedang dibuka. */
export function PageLoading({ label = "Membuka halaman", variant = "screen" }: Props) {
  const screen = variant === "screen";
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        screen
          ? "flex min-h-dvh w-full items-center justify-center bg-[#fdf8fa] px-6"
          : "flex min-h-40 w-full items-center justify-center px-6 py-12"
      }
    >
      <div className="flex max-w-xs flex-col items-center">
        <LoadingMark />
        <p className="mt-4 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-gray-500">{label}</p>
      </div>
    </div>
  );
}
