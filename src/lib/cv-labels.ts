export function jender(v: string) {
  const norm = (v || "").trim().toUpperCase();
  if (norm === "LAKI-LAKI" || norm === "L") return "男性";
  if (norm === "PEREMPUAN" || norm === "P") return "女性";
  return "";
}

export function statusNikah(v: string) {
  return ({ Lajang: "未婚", Menikah: "既婚", Cerai: "離婚" } as Record<string, string>)[v] ?? "";
}

export function ariNashi(v: string) {
  const norm = (v || "").trim().toLowerCase();
  if (norm === "ya" || norm === "有" || norm === "ada") return "有";
  if (norm === "tidak" || norm === "無" || norm === "tidak ada") return "無";
  return "";
}
