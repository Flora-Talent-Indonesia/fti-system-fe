import { assignStudentKelas, loadAllStudents, updateStudentName } from "@/lib/fti-student-account-storage";
import { loadKelasList } from "@/lib/fti-kelas-storage";

/** Nama kelas yang sedang dipakai akun. Penempatan kelas mengikuti akun, bukan salinan di profil. */
export function assignedClassNames(): Map<string, string> {
  const classes = loadKelasList();
  const names = new Map<string, string>();
  for (const account of loadAllStudents()) {
    if (Number(account.is_active) !== 1 || account.id_kelas == null) continue;
    const kelas = classes.find((row) => row.id_kelas === account.id_kelas && row.is_active === 1);
    const key = account.user_name.trim().toUpperCase();
    if (!kelas || !key) continue;
    names.set(key, kelas.nama_kelas);
  }
  return names;
}

export function withAssignedClass<T extends { no_peserta: string; kelas: string }>(students: T[]): T[] {
  const names = assignedClassNames();
  return students.map((student) => {
    const key = student.no_peserta.trim().toUpperCase();
    if (!names.has(key)) return student.kelas ? { ...student, kelas: "" } : student;
    const kelas = names.get(key) ?? "";
    return student.kelas === kelas ? student : { ...student, kelas };
  });
}

function classIdForName(name: string, currentId: number | null): number | null {
  const trimmed = name.trim();
  const active = loadKelasList().filter((row) => row.is_active === 1);
  if (!trimmed) return null;
  if (currentId != null) {
    const current = active.find((row) => row.id_kelas === currentId);
    if (current?.nama_kelas === trimmed) return currentId;
  }
  const matches = active.filter((row) => row.nama_kelas === trimmed);
  return matches.length === 1 ? matches[0].id_kelas : currentId;
}

/** Nama dan kelas di akun mengikuti data siswa yang baru disimpan. */
export function syncStudentAccount(student: { no_peserta: string; nama_lengkap: string; kelas: string }) {
  const key = student.no_peserta.trim().toUpperCase();
  if (!key) return;
  const account = loadAllStudents().find((row) => row.user_name.trim().toUpperCase() === key);
  if (!account) return;
  const nextName = student.nama_lengkap.trim();
  if (nextName && account.name.trim() !== nextName) updateStudentName(account.user_id, nextName);
  const nextClass = classIdForName(student.kelas, account.id_kelas ?? null);
  if ((account.id_kelas ?? null) !== nextClass) assignStudentKelas(account.user_id, nextClass);
}
