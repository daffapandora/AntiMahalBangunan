# AntiMahal Bangunan — Project Specification

> **Status**: `FINALIZED`

## Vision
AntiMahal Bangunan adalah sistem ERP & Kasir POS material bangunan terintegrasi yang dirancang untuk mengelola stok bahan bangunan multi-satuan, transaksi kasir berkecepatan tinggi, laporan keuangan, dan pencetakan struk termal secara akurat dan modern.

## Goals
1. **POS Kasir Cepat & Ergonomis** — Memproses transaksi penjualan ritel & grosir dengan pintasan keyboard (F2, F8, F9), pencarian instan, dan kalkulator uang pas / kembalian.
2. **Manajemen Inventaris Multi-Satuan** — Melacak stok material bangunan (sak, kaleng, batang, ons) dengan ambang batas stok minimum dan peringatan otomatis.
3. **Keamanan & Otorisasi Ketat** — Autentikasi berbasis peran (Manager, Admin, Kasir, Gudang) dengan session token HTTP-only, rate limiting, dan proteksi CSRF.
4. **Desain Kelas Dunia (Apple HIG & 58 UI Rules)** — Antarmuka modern dengan tipografi bersih, palet 60-30-10, dan mikro-interaksi responsif.

## Non-Goals (Out of Scope)
- Marketplace e-commerce publik (fokus pada operasional toko fisik & manajemen internal).
- Sistem pembayaran kartu kredit otomatis via gateway pihak ketiga luar (menggunakan EDC manual & QRIS dinamis).
