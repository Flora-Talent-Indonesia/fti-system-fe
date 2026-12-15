export const API_BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8075").replace(/\/+$/, "");

/** Mode API aktif hanya bila NEXT_PUBLIC_DEMO_MODE=0. Selain itu FE tetap memakai data demo di localStorage. */
export function isApiMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "0";
}
