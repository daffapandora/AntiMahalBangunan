import type { Metadata } from "next";
import { Toaster } from "sonner";
import { ErrorBoundary } from "@/components/error-boundary";
import "./globals.css";

export const metadata: Metadata = {
  title: "AntiMahal Bangunan | Sistem ERP & POS Material",
  description: "ERP & Kasir Terintegrasi Retail Bahan Bangunan - High Performance Architecture",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className="min-h-screen bg-background text-foreground antialiased selection:bg-orange-500/20 selection:text-orange-900"
        suppressHydrationWarning
      >
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            duration: 3500,
            className: "border border-border/60 shadow-lg backdrop-blur-md",
          }}
        />
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
