import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center">
        <div className="text-5xl mb-4">403</div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Forbidden</h1>
        <p className="text-slate-600 mb-6">
          Anda tidak memiliki izin untuk mengakses halaman ini.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-slate-800 text-white hover:bg-slate-700"
          >
            Ke Beranda
          </Link>
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            Login Ulang
          </Link>
        </div>
      </div>
    </div>
  );
}
