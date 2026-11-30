---
phase: 4
plan: 1
wave: 1
gap_closure: false
---

# Plan 4.1: UI/UX Refinement & Apple HIG Aesthetics for AntiMahal Bangunan

## Objective
Elevate the user experience of TB. AntiMahal Bangunan ERP & POS to Apple Human Interface Guidelines (HIG) standards and 58 UI rules, focusing on rapid checkout ergonomics, clear inventory status indicators, responsive mobile/tablet layout, and sleek glassmorphism visuals.

## Context
Load these files for context:
- .gsd/SPEC.md
- .gsd/ROADMAP.md
- components/pos/product-grid.tsx
- components/pos/cart-sidebar.tsx
- components/pos/payment-modal.tsx
- components/pos/receipt-modal.tsx
- app/cashier/page.tsx
- app/login/login-page-client.tsx
- app/admin/page.tsx
- components/admin/admin-layout.tsx

## Tasks

<task type="auto">
  <name>Redesign Login Screen with Apple Ambient Glassmorphism</name>
  <files>
    app/login/login-page-client.tsx
  </files>
  <action>
    Implement Apple-grade frosted glass card (backdrop-blur-2xl bg-slate-900/70 border border-white/10), diffused ambient lighting, and 1-click Demo Account Selector chips (Manager, Kasir POS, Gudang) to reduce cognitive load and checkout onboarding time.
  </action>
  <verify>
    npx tsc --noEmit && curl -I http://localhost:3000/login
  </verify>
  <done>
    Halaman login menampilkan visual modern, responsif, autofill 1-klik untuk akun demo berfungsi lancar.
  </done>
</task>

<task type="auto">
  <name>Polish POS Cashier Terminal Ergonomics & Catalog Grid</name>
  <files>
    components/pos/product-grid.tsx
    app/cashier/page.tsx
    components/pos/cart-sidebar.tsx
  </files>
  <action>
    Add instant 1-tap quick add (+) button on product cards, live in-cart counter badges, bulk quantity presets (+1, +5, +10, +25, +50) for building materials, and macOS-style keyboard shortcuts toolbar ([F2], [F8], [F9], [ESC]).
  </action>
  <verify>
    npx tsc --noEmit
  </verify>
  <done>
    Kasir dapat menambah barang ke keranjang tanpa membuka dialog, filter kategori menampilkan jumlah item, keranjang sidebar memiliki kontras tinggi.
  </done>
</task>

<task type="auto">
  <name>Refactor Payment Modal & Thermal Receipt Preview</name>
  <files>
    components/pos/payment-modal.tsx
    components/pos/receipt-modal.tsx
  </files>
  <action>
    Implement tactile segmented control (Tunai, Transfer, Debit/EDC, QRIS), dynamic cash denomination buttons (Uang Pas, +10rb, +20rb, +50rb, +100rb), instant change calculation badge, and realistic 58mm/80mm thermal receipt slip preview.
  </action>
  <verify>
    npx tsc --noEmit
  </verify>
  <done>
    Pembayaran tunai menghitung kembalian secara otomatis, struk kasir dapat dicetak dengan ukuran 58mm/80mm.
  </done>
</task>

<task type="auto">
  <name>Elevate Admin Dashboard Quick Action Cards & Navigation Feedback</name>
  <files>
    app/admin/page.tsx
    components/admin/admin-layout.tsx
  </files>
  <action>
    Ensure admin dashboard navigation has clear contextual breadcrumbs, quick shortcut to POS cashier, distinct status badges for low stock, transaction counters, and role-based action indicators.
  </action>
  <verify>
    npx tsc --noEmit
  </verify>
  <done>
    Semua tombol menu utama dashboard memiliki informasi jelas, status stok langsung terlihat, dan perpindahan ke POS instan.
  </done>
</task>
