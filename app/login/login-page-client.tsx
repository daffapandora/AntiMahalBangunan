"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Building2, Eye, EyeOff, ShieldCheck } from "lucide-react";

function formatRemaining(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins <= 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

const DEMO_ROLES = [
  { id: "admin", role: "Manager", user: "admin", pass: "admin123" },
  { id: "kasir", role: "Kasir POS", user: "kasir", pass: "kasir123" },
  { id: "gudang", role: "Gudang", user: "gudang", pass: "gudang123" },
];

export function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get("redirect");

  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  useEffect(() => {
    if (lockoutSeconds <= 0 || loading) return;
    const timer = setTimeout(() => {
      setLockoutSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearTimeout(timer);
  }, [lockoutSeconds, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password }),
      });

      const data = await res.json();

      if (data.success) {
        const roleBasedDefault = data.user?.aksesLevel === "Kasir" ? "/cashier" : "/admin";
        router.push(requestedRedirect || roleBasedDefault);
      } else {
        if (typeof data.retryAfterSeconds === "number" && data.retryAfterSeconds > 0) {
          setLockoutSeconds(data.retryAfterSeconds);
        }
        const attemptsHint =
          typeof data.remainingAttempts === "number"
            ? ` (${data.remainingAttempts} percobaan tersisa)`
            : "";
        setError((data.error || "Login gagal.") + attemptsHint);
      }
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDemo = (user: string, pass: string) => {
    setLoginId(user);
    setPassword(pass);
    setError("");
  };

  return (
    <main className="min-h-screen bg-slate-50/70 flex flex-col items-center justify-center p-4 antialiased text-slate-900 selection:bg-slate-900 selection:text-white">
      <div className="w-full max-w-[400px]">
        {/* Apple Cupertino Clean Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-xs mb-3.5 transition-transform hover:scale-105">
            <Building2 className="w-6 h-6 stroke-[1.75]" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            AntiMahal Bangunan
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-normal">
            Sistem Operasional Retail & Kasir POS
          </p>
        </div>

        {/* Minimalist Apple Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_24px_-6px_rgba(0,0,0,0.06)] p-6 sm:p-7">
          {/* Demo Account Segmented Control */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mb-2">
              <span>Akun Demo Cepat</span>
              <span className="text-[10px] text-slate-400">1-Klik Pilih</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200/50">
              {DEMO_ROLES.map((item) => {
                const isActive = loginId === item.user;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectDemo(item.user, item.pass)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-all text-center cursor-pointer ${
                      isActive
                        ? "bg-white text-slate-900 shadow-xs font-semibold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                    }`}
                  >
                    {item.role}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-rose-700 text-xs flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span className="flex-1">{error}</span>
              </div>
            )}

            {lockoutSeconds > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-800 text-xs flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span className="flex-1">
                  Akun ditangguhkan sementara. Coba dalam {formatRemaining(lockoutSeconds)}.
                </span>
              </div>
            )}

            <div>
              <label
                htmlFor="loginId"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                ID Pengguna
              </label>
              <input
                id="loginId"
                type="text"
                name="loginId"
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="admin, kasir, atau gudang"
                className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition-all"
                autoFocus
                required
                disabled={loading}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Kata Sandi
                </label>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full px-3 py-2 bg-slate-50/60 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition-all pr-10"
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                  aria-label={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !loginId || !password || lockoutSeconds > 0}
              className="w-full mt-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-medium text-xs sm:text-sm rounded-xl transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </button>
          </form>
        </div>

        {/* Security & System Status Footer */}
        <div className="flex items-center justify-center gap-2 text-slate-400 text-[11px] mt-6 tracking-tight">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
          <span>RBAC Protection • Sesi Terenkripsi JWT</span>
        </div>
      </div>
    </main>
  );
}
