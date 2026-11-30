import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogIn } from "lucide-react";

export default function ForbiddenRoutePage() {
  return (
    <div className="min-h-screen bg-slate-50/50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs p-8 text-center backdrop-blur-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-center justify-center mx-auto mb-4 text-amber-600">
          <ShieldAlert className="w-6 h-6" />
        </div>
        
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Status 403 • Akses Terbatas
        </span>
        <h1 className="text-xl font-semibold text-slate-900 mt-1 tracking-tight">
          Akses Tidak Diizinkan
        </h1>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          Akun Anda tidak memiliki hak akses (Role RBAC) untuk modul ini. Hubungi Manager Toko jika Anda membutuhkan otorisasi tambahan.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Ganti Akun</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
