// components/Navigation.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Role } from "@/lib/types";

interface NavigationProps {
  role?: Role;
}

export default function Navigation({ role }: NavigationProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <nav className="bg-blue-600 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex items-center gap-6">
          <Link href={role === Role.ADMIN ? "/admin" : "/cashier"} className="text-xl font-bold">
            BuildingStorePOS
          </Link>

          {role === Role.ADMIN && (
            <>
              <Link href="/admin" className="hover:text-blue-200">
                Dashboard
              </Link>
              <Link href="/admin/products" className="hover:text-blue-200">
                Products
              </Link>
              <Link href="/admin/reports" className="hover:text-blue-200">
                Reports
              </Link>
            </>
          )}
        </div>

        <button onClick={handleLogout} className="bg-blue-700 px-4 py-2 rounded hover:bg-blue-800">
          Logout
        </button>
      </div>
    </nav>
  );
}
