"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Database,
  Warehouse,
  ShoppingCart,
  Receipt,
  Wallet,
  BarChart3,
  Users,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  X,
  Building2,
  Loader2,
} from "lucide-react";
import type { AksesLevel } from "@prisma/client";
import { getNavItemsForRole } from "@/lib/permissions";

// Icon mapping
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Database,
  Warehouse,
  ShoppingCart,
  Receipt,
  Wallet,
  BarChart3,
  Users,
};

interface UserInfo {
  id: number;
  loginId: string;
  namaLogin: string;
  aksesLevel: AksesLevel;
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());

  // Fetch current user
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
        } else {
          router.push("/login");
        }
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }, [router]);

  const toggleMenu = useCallback((href: string) => {
    setExpandedMenus((prev) => {
      const next = new Set(prev);
      if (next.has(href)) next.delete(href);
      else next.add(href);
      return next;
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-orange-600 mx-auto mb-4" />
          <p className="text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const navItems = getNavItemsForRole(user.aksesLevel);

  const roleBadgeColor: Record<string, string> = {
    Manager: "bg-purple-500/15 text-purple-300 border border-purple-500/30",
    Admin: "bg-blue-500/15 text-blue-300 border border-blue-500/30",
    Kasir: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
    Gudang: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile sidebar overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full bg-slate-900 text-white transition-all duration-300 flex flex-col
          ${sidebarOpen ? "w-64" : "w-16"}
          ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-700">
          <div className="shrink-0 w-8 h-8 rounded-lg bg-linear-to-br from-orange-500 to-orange-600 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold text-white whitespace-nowrap">
                ANTIMAHAL
              </h1>
              <p className="text-[10px] text-slate-400 whitespace-nowrap">
                Bangunan ERP
              </p>
            </div>
          )}
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="ml-auto lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {navItems.map((item) => {
            const IconComp = item.icon ? ICON_MAP[item.icon] : null;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href) ||
                  !!item.children?.some((c) => pathname.startsWith(c.href));
            const isExpanded =
              expandedMenus.has(item.href) ||
              !!item.children?.some((child) => pathname.startsWith(child.href));

            if (item.children && item.children.length > 0) {
              return (
                <div key={item.href} className="space-y-0.5">
                  <button
                    onClick={() => toggleMenu(item.href)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors
                      ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }
                    `}
                  >
                    {IconComp && (
                      <IconComp
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-white" : "text-slate-400"
                        }`}
                      />
                    )}
                    {sidebarOpen && (
                      <>
                        <span className="flex-1 text-left tracking-tight">{item.label}</span>
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </>
                    )}
                  </button>
                  {sidebarOpen && isExpanded && (
                    <div className="ml-3 mt-1 space-y-0.5 border-l border-slate-800 pl-3">
                      {item.children.map((child) => {
                        const childActive =
                          child.href === "/admin"
                            ? pathname === "/admin"
                            : pathname.startsWith(child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`block px-3 py-1.5 rounded-lg text-xs transition-colors
                              ${
                                childActive
                                  ? "bg-white/10 text-white font-medium"
                                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                              }
                            `}
                            onClick={() => setMobileSidebarOpen(false)}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors
                  ${
                    isActive
                      ? "bg-white/10 text-white"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }
                `}
                onClick={() => setMobileSidebarOpen(false)}
              >
                {IconComp && (
                  <IconComp
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                )}
                {sidebarOpen && <span className="tracking-tight">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User info + Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          {sidebarOpen ? (
            <div className="flex items-center gap-3 p-1">
              <div className="relative shrink-0 w-8 h-8 rounded-full bg-linear-to-br from-slate-700 to-slate-800 border border-slate-600/50 flex items-center justify-center text-xs font-bold text-white shadow-xs">
                {user.namaLogin.charAt(0).toUpperCase()}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-slate-900" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white truncate leading-tight">
                  {user.namaLogin}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-semibold uppercase tracking-wider ${roleBadgeColor[user.aksesLevel] || "bg-slate-700 text-slate-300"}`}
                  >
                    {user.aksesLevel}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                title="Keluar (Logout)"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex justify-center text-slate-400 hover:text-rose-400 p-2 rounded-lg hover:bg-slate-800 transition-colors"
              title="Keluar (Logout)"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div
        className={`transition-all duration-300 ${sidebarOpen ? "lg:ml-64" : "lg:ml-16"}`}
      >
        {/* Apple-style Frosted Header */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-white/85 border-b border-slate-200/80 px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileSidebarOpen(true);
                } else {
                  setSidebarOpen(!sidebarOpen);
                }
              }}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb / Context */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>AntiMahal Bangunan</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-700 font-semibold capitalize">
                {pathname.replace("/admin", "").replace("/", " / ") || "Dashboard Utama"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Link to Cashier POS (Essentialism & Guidance) */}
            <Link
              href="/cashier"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200 transition-colors shadow-2xs"
              title="Buka Antarmuka Kasir Point of Sales"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Buka POS Kasir</span>
              <span className="sm:hidden">POS</span>
            </Link>

            {/* User Pill */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {user.namaLogin}
                </p>
                <p className="text-[10px] text-slate-400 font-mono">
                  ID: {user.loginId}
                </p>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${roleBadgeColor[user.aksesLevel] || "bg-slate-100 text-slate-600"}`}
              >
                {user.aksesLevel}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-6 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
