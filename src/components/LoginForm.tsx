"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-hot-toast";
import { loginApi } from "@/lib/api/auth-api";
import { homePathFor, takeAuthNotice } from "@/lib/api/auth-session";
import { isApiMode } from "@/lib/api/config";
import { verifyFtiAdminLogin } from "@/lib/fti-admin-account";
import { findLpkByUsername, lpkCanLogin, seedLpkAccountsIfEmpty } from "@/lib/lpk-account-storage";

export function LoginForm() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (window.location.pathname === "/login" && window.location.search) {
      router.replace("/login");
    }
    const notice = takeAuthNotice();
    if (notice) toast.error(notice);
  }, [router]);

  const handleApiLogin = async () => {
    setIsLoading(true);
    const result = await loginApi(userName, password);
    if (!result.ok) {
      setIsLoading(false);
      toast.error(result.message);
      return;
    }
    toast.success(`Selamat datang, ${result.user.name}`);
    router.replace(homePathFor(result.user));
  };

  const handleLogin = async () => {
    if (isLoading) return;

    if (!userName.trim() || !password.trim()) {
      toast.error("Username dan password wajib diisi.");
      return;
    }

    if (isApiMode()) {
      await handleApiLogin();
      return;
    }

    seedLpkAccountsIfEmpty();
    const lpkAccount = findLpkByUsername(userName);
    if (lpkAccount && !lpkCanLogin(lpkAccount)) {
      toast.error(
        lpkAccount.isActive
          ? "MOU LPK sudah berakhir. Login ditutup sampai FTI memperpanjang MOU. Data tidak dihapus."
          : "Akun LPK nonaktif. Data tetap tersimpan."
      );
      return;
    }

    const adminCheck = verifyFtiAdminLogin(userName, password);
    if (adminCheck === false) {
      toast.error("Password akun Admin FTI tidak sesuai.");
      return;
    }
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsLoading(false);
    toast.success(`Selamat datang, ${userName.trim()}`);
    router.replace("/");
  };

  return (
    <div className="w-full max-w-sm">
      <h2 className="font-[family-name:var(--font-montserrat)] text-2xl font-bold text-matte-black uppercase tracking-wide mb-10 text-center">
        Login
      </h2>

      <div className="space-y-6">
        <div>
          <label
            htmlFor="username"
            className="block text-[11px] font-[family-name:var(--font-montserrat)] font-bold text-matte-black uppercase tracking-widest mb-2"
          >
            Username
          </label>
          <input
            id="username"
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            className="input-field"
            placeholder="Masukkan username"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-[11px] font-[family-name:var(--font-montserrat)] font-bold text-matte-black uppercase tracking-widest mb-2"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleLogin();
              }}
              autoComplete="current-password"
              className="input-field pr-11"
              placeholder="Masukkan password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-gray hover:text-primary-pink transition-colors"
            >
              {showPassword ? (
                <EyeOff size={18} strokeWidth={1.75} />
              ) : (
                <Eye size={18} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogin()}
          disabled={isLoading}
          className="btn-primary w-full text-xs disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {isLoading ? (
            <span className="inline-flex items-center justify-center gap-2">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
              Memproses
            </span>
          ) : (
            "Login"
          )}
        </button>
      </div>
    </div>
  );
}
