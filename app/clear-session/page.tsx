// app/clear-session/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ClearSessionPage() {
  const router = useRouter();
  const [isClearing, setIsClearing] = useState(true);

  useEffect(() => {
    const clearSession = async () => {
      try {
        // Call logout API to clear cookies
        await fetch("/api/auth/logout", { method: "POST" });
        
        // Clear local storage
        localStorage.clear();
        sessionStorage.clear();
        
        setTimeout(() => {
          setIsClearing(false);
          // Redirect to login after 1 second
          setTimeout(() => {
            window.location.href = "/login";
          }, 1000);
        }, 500);
      } catch (error) {
        console.error("Failed to clear session:", error);
        setIsClearing(false);
      }
    };

    clearSession();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
        {isClearing ? (
          <>
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-600 mx-auto mb-6"></div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Membersihkan Session
            </h1>
            <p className="text-slate-600">
              Menghapus semua data login dan cookies...
            </p>
          </>
        ) : (
          <>
            <div className="bg-green-100 rounded-full h-16 w-16 flex items-center justify-center mx-auto mb-6">
              <svg
                className="h-10 w-10 text-green-600"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">
              Session Dihapus!
            </h1>
            <p className="text-slate-600 mb-4">
              Anda akan diarahkan ke halaman login...
            </p>
            <a
              href="/login"
              className="inline-block px-6 py-2 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700"
            >
              Ke Halaman Login
            </a>
          </>
        )}
      </div>
    </div>
  );
}
