// lib/permissions.ts
// RBAC Permission System for AntiMahal Bangunan
// 4 Roles: Manager, Admin, Kasir, Gudang

import type { AksesLevel } from "@prisma/client";

// ============================================
// PERMISSION DEFINITIONS
// ============================================

export const PERMISSIONS = {
    // Dashboard
    VIEW_DASHBOARD: "view_dashboard",

    // Master Data
    MANAGE_USERS: "manage_users",
    VIEW_MASTER: "view_master",
    MANAGE_MASTER: "manage_master",

    // Gudang
    VIEW_GUDANG: "view_gudang",
    MANAGE_MUTASI: "manage_mutasi",
    MANAGE_STOK_OPNAME: "manage_stok_opname",
    MANAGE_PENERIMAAN: "manage_penerimaan",

    // Pembelian
    VIEW_PEMBELIAN: "view_pembelian",
    MANAGE_PO: "manage_po",
    MANAGE_FAKTUR_BELI: "manage_faktur_beli",
    MANAGE_RETUR_BELI: "manage_retur_beli",

    // Penjualan
    VIEW_PENJUALAN: "view_penjualan",
    MANAGE_SO: "manage_so",
    MANAGE_FAKTUR_JUAL: "manage_faktur_jual",
    MANAGE_RETUR_JUAL: "manage_retur_jual",

    // Keuangan
    VIEW_KEUANGAN: "view_keuangan",
    MANAGE_PELUNASAN_HUTANG: "manage_pelunasan_hutang",
    MANAGE_PELUNASAN_PIUTANG: "manage_pelunasan_piutang",
    MANAGE_DP: "manage_dp",
    MANAGE_BIAYA_PENDAPATAN: "manage_biaya_pendapatan",
    MANAGE_MUTASI_DANA: "manage_mutasi_dana",
    MANAGE_CEK_GIRO: "manage_cek_giro",
    MANAGE_TUTUP_BUKU: "manage_tutup_buku",

    // Laporan
    VIEW_LAPORAN_INVENTORY: "view_laporan_inventory",
    VIEW_LAPORAN_KEUANGAN: "view_laporan_keuangan",

    // Stok
    VIEW_STOK: "view_stok",

    // Override
    OVERRIDE_HARGA_MINIMUM: "override_harga_minimum",
    OVERRIDE_PLAFOND: "override_plafond",
    OVERRIDE_STOK_MINUS: "override_stok_minus",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ============================================
// ROLE-PERMISSION MATRIX
// ============================================

const ROLE_PERMISSIONS: Record<AksesLevel, Permission[]> = {
    Manager: Object.values(PERMISSIONS), // Full access

    Admin: [
        PERMISSIONS.VIEW_DASHBOARD,
        PERMISSIONS.VIEW_MASTER,
        PERMISSIONS.MANAGE_MASTER,
        PERMISSIONS.VIEW_GUDANG,
        PERMISSIONS.MANAGE_MUTASI,
        PERMISSIONS.MANAGE_STOK_OPNAME,
        PERMISSIONS.MANAGE_PENERIMAAN,
        PERMISSIONS.VIEW_PEMBELIAN,
        PERMISSIONS.MANAGE_PO,
        PERMISSIONS.MANAGE_FAKTUR_BELI,
        PERMISSIONS.MANAGE_RETUR_BELI,
        PERMISSIONS.VIEW_PENJUALAN,
        PERMISSIONS.MANAGE_SO,
        PERMISSIONS.MANAGE_FAKTUR_JUAL,
        PERMISSIONS.MANAGE_RETUR_JUAL,
        PERMISSIONS.VIEW_KEUANGAN,
        PERMISSIONS.MANAGE_PELUNASAN_HUTANG,
        PERMISSIONS.MANAGE_PELUNASAN_PIUTANG,
        PERMISSIONS.MANAGE_DP,
        PERMISSIONS.MANAGE_BIAYA_PENDAPATAN,
        PERMISSIONS.MANAGE_MUTASI_DANA,
        PERMISSIONS.MANAGE_CEK_GIRO,
        PERMISSIONS.VIEW_LAPORAN_INVENTORY,
        PERMISSIONS.VIEW_STOK,
        PERMISSIONS.OVERRIDE_STOK_MINUS,
    ],

    Kasir: [
        PERMISSIONS.VIEW_PENJUALAN,
        PERMISSIONS.MANAGE_FAKTUR_JUAL,
        PERMISSIONS.MANAGE_PELUNASAN_PIUTANG,
        PERMISSIONS.VIEW_STOK,
    ],

    Gudang: [
        PERMISSIONS.VIEW_GUDANG,
        PERMISSIONS.MANAGE_STOK_OPNAME,
        PERMISSIONS.MANAGE_MUTASI,
        PERMISSIONS.MANAGE_PENERIMAAN,
        PERMISSIONS.VIEW_STOK,
        PERMISSIONS.VIEW_LAPORAN_INVENTORY,
    ],
};

// ============================================
// PERMISSION CHECK FUNCTIONS
// ============================================

/**
 * Check if a role has a specific permission
 */
export function hasPermission(aksesLevel: AksesLevel, permission: Permission): boolean {
    const perms = ROLE_PERMISSIONS[aksesLevel];
    if (!perms) return false;
    return perms.includes(permission);
}

/**
 * Check if a role has ANY of the given permissions
 */
export function hasAnyPermission(aksesLevel: AksesLevel, permissions: Permission[]): boolean {
    return permissions.some((p) => hasPermission(aksesLevel, p));
}

/**
 * Check if a role has ALL of the given permissions
 */
export function hasAllPermissions(aksesLevel: AksesLevel, permissions: Permission[]): boolean {
    return permissions.every((p) => hasPermission(aksesLevel, p));
}

/**
 * Get all permissions for a role
 */
export function getPermissionsForRole(aksesLevel: AksesLevel): Permission[] {
    return ROLE_PERMISSIONS[aksesLevel] || [];
}

// ============================================
// NAVIGATION ITEMS (based on role permissions)
// ============================================

export interface NavItem {
    label: string;
    href: string;
    icon?: string;
    permission: Permission;
    children?: NavItem[];
}

export const NAV_ITEMS: NavItem[] = [
    { label: "Dashboard", href: "/admin", icon: "LayoutDashboard", permission: PERMISSIONS.VIEW_DASHBOARD },
    {
        label: "Master Data",
        href: "/admin/master",
        icon: "Database",
        permission: PERMISSIONS.VIEW_MASTER,
        children: [
            { label: "Kategori", href: "/admin/master/kategori", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Satuan", href: "/admin/master/satuan", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Barang", href: "/admin/master/barang", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Supplier", href: "/admin/master/supplier", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Customer", href: "/admin/master/customer", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Relasi", href: "/admin/master/relasi", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Pegawai", href: "/admin/master/pegawai", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Kas & Bank", href: "/admin/master/kas-bank", permission: PERMISSIONS.VIEW_MASTER },
            { label: "Akun", href: "/admin/master/akun", permission: PERMISSIONS.VIEW_MASTER },
        ],
    },
    {
        label: "Gudang",
        href: "/admin/gudang",
        icon: "Warehouse",
        permission: PERMISSIONS.VIEW_GUDANG,
        children: [
            { label: "Mutasi Antar Barang", href: "/admin/gudang/mutasi", permission: PERMISSIONS.MANAGE_MUTASI },
            { label: "Stok Opname", href: "/admin/gudang/stok-opname", permission: PERMISSIONS.MANAGE_STOK_OPNAME },
        ],
    },
    {
        label: "Pembelian",
        href: "/admin/pembelian",
        icon: "ShoppingCart",
        permission: PERMISSIONS.VIEW_PEMBELIAN,
        children: [
            { label: "Purchase Order", href: "/admin/pembelian/po", permission: PERMISSIONS.MANAGE_PO },
            { label: "Penerimaan Barang", href: "/admin/pembelian/grn", permission: PERMISSIONS.MANAGE_PENERIMAAN },
            { label: "Faktur Beli", href: "/admin/pembelian/faktur-beli", permission: PERMISSIONS.MANAGE_FAKTUR_BELI },
            { label: "Retur Pembelian", href: "/admin/pembelian/retur", permission: PERMISSIONS.MANAGE_RETUR_BELI },
        ],
    },
    {
        label: "Penjualan",
        href: "/admin/penjualan",
        icon: "Receipt",
        permission: PERMISSIONS.VIEW_PENJUALAN,
        children: [
            { label: "Sales Order", href: "/admin/penjualan/so", permission: PERMISSIONS.MANAGE_SO },
            { label: "Faktur Jual", href: "/admin/penjualan/faktur-jual", permission: PERMISSIONS.MANAGE_FAKTUR_JUAL },
            { label: "Retur Jual", href: "/admin/penjualan/retur-jual", permission: PERMISSIONS.MANAGE_RETUR_JUAL },
            { label: "Pengeluaran Barang", href: "/admin/penjualan/pengeluaran-barang", permission: PERMISSIONS.MANAGE_FAKTUR_JUAL },
        ],
    },
    {
        label: "Keuangan",
        href: "/admin/keuangan",
        icon: "Wallet",
        permission: PERMISSIONS.VIEW_KEUANGAN,
        children: [
            { label: "Pelunasan Hutang", href: "/admin/keuangan/pelunasan-hutang", permission: PERMISSIONS.MANAGE_PELUNASAN_HUTANG },
            { label: "DP Customer", href: "/admin/keuangan/dp-customer", permission: PERMISSIONS.MANAGE_DP },
            { label: "Pelunasan Piutang", href: "/admin/keuangan/pelunasan-piutang", permission: PERMISSIONS.MANAGE_PELUNASAN_PIUTANG },
            { label: "Pengeluaran Biaya", href: "/admin/keuangan/pengeluaran-biaya", permission: PERMISSIONS.MANAGE_BIAYA_PENDAPATAN },
            { label: "Penerimaan Pendapatan", href: "/admin/keuangan/penerimaan-pendapatan", permission: PERMISSIONS.MANAGE_BIAYA_PENDAPATAN },
            { label: "Mutasi Dana", href: "/admin/keuangan/mutasi-dana", permission: PERMISSIONS.MANAGE_MUTASI_DANA },
            { label: "Cek & Giro", href: "/admin/keuangan/cek-giro", permission: PERMISSIONS.MANAGE_CEK_GIRO },
            { label: "Tutup Buku", href: "/admin/keuangan/tutup-buku", permission: PERMISSIONS.MANAGE_TUTUP_BUKU },
        ],
    },
    {
        label: "Laporan",
        href: "/admin/laporan",
        icon: "BarChart3",
        permission: PERMISSIONS.VIEW_LAPORAN_INVENTORY,
        children: [
            { label: "Rekap Stok", href: "/admin/laporan/rekap-stok", permission: PERMISSIONS.VIEW_LAPORAN_INVENTORY },
            { label: "Kartu Stok", href: "/admin/laporan/kartu-stok", permission: PERMISSIONS.VIEW_LAPORAN_INVENTORY },
            { label: "Minimal Stok", href: "/admin/laporan/minimal-stok", permission: PERMISSIONS.VIEW_LAPORAN_INVENTORY },
            { label: "Mutasi Kas/Bank", href: "/admin/laporan/mutasi-kas", permission: PERMISSIONS.VIEW_LAPORAN_KEUANGAN },
            { label: "Umur Hutang", href: "/admin/laporan/umur-hutang", permission: PERMISSIONS.VIEW_LAPORAN_KEUANGAN },
            { label: "Umur Piutang", href: "/admin/laporan/umur-piutang", permission: PERMISSIONS.VIEW_LAPORAN_KEUANGAN },
            { label: "Laba/Rugi", href: "/admin/laporan/laba-rugi", permission: PERMISSIONS.VIEW_LAPORAN_KEUANGAN },
        ],
    },
    {
        label: "User Management",
        href: "/admin/users",
        icon: "Users",
        permission: PERMISSIONS.MANAGE_USERS,
    },
];

/**
 * Get filtered nav items based on user role
 */
export function getNavItemsForRole(aksesLevel: AksesLevel): NavItem[] {
    return NAV_ITEMS.filter((item) => hasPermission(aksesLevel, item.permission)).map((item) => ({
        ...item,
        children: item.children?.filter((child) => hasPermission(aksesLevel, child.permission)),
    }));
}
