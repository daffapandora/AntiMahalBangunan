// app/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShoppingCart } from "lucide-react";

import { Role } from "@/lib/types";

type LoginMode = "cashier" | "admin";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginMode, setLoginMode] = useState<LoginMode | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (data.success) {
        // Validate role matches selected mode
        if (loginMode === "admin" && data.user.role !== Role.ADMIN) {
          setError("Akun ini tidak memiliki akses Admin");
          setLoading(false);
          return;
        }
        if (loginMode === "cashier" && data.user.role !== Role.CASHIER) {
          setError("Akun ini tidak memiliki akses Kasir");
          setLoading(false);
          return;
        }

        // Redirect based on selected mode
        if (loginMode === "admin") {
          router.push("/admin");
        } else {
          router.push("/cashier");
        }
      } else {
        setError(data.error || "Login gagal");
      }
    } catch (err) {
      setError("Koneksi error. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Show mode selection first
  if (!loginMode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-4 sm:p-8 w-full max-w-2xl border-t-4 border-orange-600">
          <h1 className="text-2xl sm:text-3xl font-bold text-center mb-2 text-slate-800">Anti Mahal Bangunan</h1>
          <p className="text-slate-600 text-center mb-6 sm:mb-8 font-medium text-sm sm:text-base">Pilih Mode Login</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Cashier Mode */}
            <button
              onClick={() => setLoginMode("cashier")}
              className="group relative bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 border-2 border-blue-300 rounded-xl p-6 sm:p-8 transition-all duration-200 transform hover:scale-105 hover:shadow-xl"
            >
              <div className="flex flex-col items-center text-center space-y-3 sm:space-y-4">
                <div className="bg-blue-600 text-white p-3 sm:p-4 rounded-full group-hover:bg-blue-700 transition-colors">
                  <ShoppingCart className="h-8 w-8 sm:h-10 sm:w-10" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mb-2">Kasir</h2>
                  <p className="text-slate-600 text-xs sm:text-sm">
                    Login sebagai kasir untuk melakukan transaksi penjualan
                  </p>
                </div>
                <div className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold group-hover:bg-blue-700 transition-colors text-sm sm:text-base">
                  Pilih Kasir →
                </div>
              </div>
            </button>

            {/* Admin Mode */}
            <button
              onClick={() => setLoginMode("admin")}
              className="group relative bg-gradient-to-br from-orange-50 to-orange-100 hover:from-orange-100 hover:to-orange-200 border-2 border-orange-300 rounded-xl p-6 sm:p-8 transition-all duration-200 transform hover:scale-105 hover:shadow-xl"
            >
              <div className="flex flex-col items-center text-center space-y-3 sm:space-y-4">
                <div className="bg-orange-600 text-white p-3 sm:p-4 rounded-full group-hover:bg-orange-700 transition-colors">
                  <ShieldCheck className="h-8 w-8 sm:h-10 sm:w-10" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mb-2">Admin</h2>
                  <p className="text-slate-600 text-xs sm:text-sm">
                    Login sebagai admin untuk mengelola sistem dan data
                  </p>
                </div>
                <div className="mt-4 px-4 py-2 bg-orange-600 text-white rounded-lg font-semibold group-hover:bg-orange-700 transition-colors text-sm sm:text-base">
                  Pilih Admin →
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-md border-t-4 border-orange-600">
        {/* Back button */}
        <button
          onClick={() => {
            setLoginMode(null);
            setError("");
            setUsername("");
            setPassword("");
          }}
          className="mb-4 text-slate-600 hover:text-slate-800 flex items-center gap-2 font-medium text-sm sm:text-base"
        >
          ← Kembali
        </button>

        <div className="flex items-center justify-center gap-3 mb-2">
          {loginMode === "cashier" ? (
            <ShoppingCart className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
          ) : (
            <ShieldCheck className="h-6 w-6 sm:h-8 sm:w-8 text-orange-600" />
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
            Login {loginMode === "cashier" ? "Kasir" : "Admin"}
          </h1>
        </div>
        <p className="text-slate-600 text-center mb-6 sm:mb-8 font-medium text-sm sm:text-base">Anti Mahal Bangunan</p>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded mb-4 font-medium text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-2 text-slate-700">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 sm:py-3 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-slate-800 font-medium text-sm sm:text-base"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2 text-slate-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 sm:py-3 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-slate-800 font-medium text-sm sm:text-base"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-orange-600 to-orange-700 text-white py-2 sm:py-3 rounded-lg font-bold text-base sm:text-lg hover:from-orange-700 hover:to-orange-800 disabled:from-slate-400 disabled:to-slate-500 shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
          >
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>

        <div className="mt-6 p-3 sm:p-4 bg-slate-50 rounded-lg border-2 border-slate-200 text-xs sm:text-sm">
          <p className="font-bold mb-2 text-slate-800">Akun Demo:</p>
          {loginMode === "admin" ? (
            <>
              <p className="text-slate-700"><span className="font-semibold">Admin:</span> <code className="bg-slate-200 px-2 py-1 rounded text-slate-800 font-mono text-xs">admin / admin123</code></p>
              <p className="text-xs text-slate-500 mt-2">
                (Admin default dibuat otomatis saat setup)
              </p>
            </>
          ) : (
            <>
              <p className="text-slate-700"><span className="font-semibold">Kasir:</span> <code className="bg-slate-200 px-2 py-1 rounded text-slate-800 font-mono text-xs">kasir / kasir123</code></p>
              <p className="text-xs text-slate-500 mt-2">
                (Akun kasir dapat dibuat oleh admin)
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}