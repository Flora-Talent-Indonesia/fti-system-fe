export type LpkMitraAccount = {
  id: string;
  /** id_lpk di database (mode API). */
  dbId?: number;
  /** Kode tampilan, misalnya MFTI01. */
  code: string;
  name: string;
  userName: string;
  kota: string;
  /** Demo FE only — integrasi backend nanti */
  password: string;
  isActive: boolean;
  contactName?: string;
  contactPhone?: string;
  mouStart?: string;
  mouEnd?: string;
  mouFileName?: string;
  /** Nama file MOU yang tersimpan di server (mode API). */
  mouFile?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
};
