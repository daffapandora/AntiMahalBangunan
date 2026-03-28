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
import { getNavItemsForRole, type NavItem } from "@/lib/permissions";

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

  // Auto-expand active menu
  useEffect(() => {
    if (!user) return;
    const navItems = getNavItemsForRole(user.aksesLevel);
    for (const item of navItems) {
      if (item.children?.some((child) => pathname.startsWith(child.href))) {
        setExpandedMenus((prev) => new Set(prev).add(item.href));
      }
    }
  }, [pathname, user]);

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
    Manager: "bg-purple-100 text-purple-700",
    Admin: "bg-blue-100 text-blue-700",
    Kasir: "bg-green-100 text-green-700",
    Gudang: "bg-yellow-100 text-yellow-700",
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
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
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
        <nav className="flex-1 overflow-y-auto py-2 px-2">
          {navItems.map((item) => {
            const IconComp = item.icon ? ICON_MAP[item.icon] : null;
            const isActive =
              pathname === item.href ||
              item.children?.some((c) => pathname.startsWith(c.href));
            const isExpanded = expandedMenus.has(item.href);

            if (item.children && item.children.length > 0) {
              return (
                <div key={item.href} className="mb-0.5">
                  <button
                    onClick={() => toggleMenu(item.href)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors
                      ${isActive ? "bg-orange-600/20 text-orange-400" : "text-slate-300 hover:bg-slate-800 hover:text-white"}
                    `}
                  >
                    {IconComp && <IconComp className="w-4 h-4 flex-shrink-0" />}
                    {sidebarOpen && (
                      <>
                        <span className="flex-1 text-left">{item.label}</span>
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </>
                    )}
                  </button>
                  {sidebarOpen && isExpanded && (
                    <div className="ml-4 mt-0.5 space-y-0.5 border-l border-slate-700 pl-3">
                      {item.children.map((child) => {
                        const childActive = pathname.startsWith(child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`block px-3 py-2 rounded-lg text-xs transition-colors
                              ${childActive ? "bg-orange-600/20 text-orange-400" : "text-slate-400 hover:bg-slate-800 hover:text-white"}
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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-0.5 transition-colors
                  ${isActive ? "bg-orange-600/20 text-orange-400" : "text-slate-300 hover:bg-slate-800 hover:text-white"}
                `}
                onClick={() => setMobileSidebarOpen(false)}
              >
                {IconComp && <IconComp className="w-4 h-4 flex-shrink-0" />}
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User info + Logout */}
        <div className="p-3 border-t border-slate-700">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                {user.namaLogin.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">
                  {user.namaLogin}
                </p>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${roleBadgeColor[user.aksesLevel] || "bg-slate-700 text-slate-300"}`}
                >
                  {user.aksesLevel}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex justify-center text-slate-400 hover:text-red-400"
              title="Logout"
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
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileSidebarOpen(true);
              } else {
                setSidebarOpen(!sidebarOpen);
              }
            }}
            className="text-slate-600 hover:text-slate-900"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500 hidden sm:inline">
              {user.namaLogin}
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleBadgeColor[user.aksesLevel] || "bg-slate-100 text-slate-600"}`}
            >
              {user.aksesLevel}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
