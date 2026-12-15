import { LoadingMark } from "@/components/PageLoading";

interface LoadingOverlayProps {
  text?: string;
  fixed?: boolean;
}

const LoadingOverlay = ({ text = "Memproses", fixed = false }: LoadingOverlayProps) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${fixed ? "fixed" : "absolute"} inset-0 z-50 flex items-center justify-center bg-[#fdf8fa]/85 px-6 backdrop-blur-[2px]`}
    >
      <div className="flex max-w-xs flex-col items-center">
        <LoadingMark />
        {text ? (
          <p className="mt-4 text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-gray-500">{text}</p>
        ) : null}
      </div>
    </div>
  );
};

export default LoadingOverlay;
