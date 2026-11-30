// components/pos/receipt-modal.tsx
"use client";

import { useRef, useState, useEffect } from "react";
import { X, Printer } from "lucide-react";

interface ReceiptItem {
    name: string;
    qty: number;
    unit: string;
    price: number;
    subtotal: number;
}

interface ReceiptData {
    invoiceNo: string;
    date: string;
    cashierName: string;
    customerName?: string;
    items: ReceiptItem[];
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    cash: number;
    change: number;
    paymentMethod: string;
}

interface StoreInfo {
    name: string;
    address: string;
    phone: string;
    email: string;
    taxRate: number;
    showLogo: boolean;
    showTax: boolean;
}

interface ReceiptModalProps {
    isOpen: boolean;
    onClose: () => void;
    receiptData: ReceiptData;
}

export function ReceiptModal({ isOpen, onClose, receiptData }: ReceiptModalProps) {
    const receiptRef = useRef<HTMLDivElement>(null);
    const [storeInfo, setStoreInfo] = useState<StoreInfo>({
        name: "Anti Mahal Bangunan",
        address: "Jl. Pembangunan No. 123, Jakarta",
        phone: "+62 812-3456-7890",
        email: "info@antimahalbangunan.com",
        taxRate: 11,
        showLogo: true,
        showTax: true,
    });

    const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm">("80mm");

    // Fetch store info from settings when modal opens
    useEffect(() => {
        if (isOpen) {
            fetch("/api/pos/settings")
                .then((res) => res.json())
                .then((data) => {
                    if (data.success && data.storeInfo) {
                        setStoreInfo(data.storeInfo);
                    }
                })
                .catch((err) => console.error("Failed to fetch store settings:", err));
        }
    }, [isOpen]);

    const handlePrint = () => {
        const printContent = receiptRef.current?.innerHTML;
        if (!printContent) return;

        const printWindow = window.open("", "_blank");
        if (!printWindow) return;

        const is58 = paperWidth === "58mm";
        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Struk - ${receiptData.invoiceNo}</title>
          <style>
            @page {
              size: ${is58 ? "58mm auto" : "80mm auto"};
              margin: 0;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: ${is58 ? "10px" : "12px"};
              width: ${is58 ? "54mm" : "76mm"};
              margin: 0 auto;
              padding: 4px;
              color: #000;
              line-height: 1.25;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .border-dashed { border-top: 1px dashed #000; padding-top: 6px; margin-top: 6px; }
            .flex { display: flex; justify-content: space-between; }
            .mb-1 { margin-bottom: 3px; }
            .mb-2 { margin-bottom: 6px; }
            .text-lg { font-size: ${is58 ? "13px" : "15px"}; }
            .text-sm { font-size: ${is58 ? "9px" : "11px"}; }
            .text-xs { font-size: ${is58 ? "8px" : "10px"}; }
            @media print {
              html, body {
                width: ${is58 ? "54mm" : "76mm"} !important;
                margin: 0 !important;
                padding: 2mm !important;
              }
            }
          </style>
        </head>
        <body>${printContent}</body>
      </html>
    `);

        printWindow.document.close();
        setTimeout(() => {
            printWindow.print();
        }, 200);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[92vh] flex flex-col border border-slate-200/80 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <span>🧾</span> Struk Pembayaran Kasir
                        </h2>
                        <div className="flex items-center gap-1.5 mt-1.5">
                            <span className="text-[11px] font-medium text-slate-400">Kertas:</span>
                            <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
                                <button
                                    type="button"
                                    onClick={() => setPaperWidth("58mm")}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                                        paperWidth === "58mm"
                                            ? "bg-white text-slate-900 shadow-xs"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    58mm (Mini)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPaperWidth("80mm")}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                                        paperWidth === "80mm"
                                            ? "bg-white text-slate-900 shadow-xs"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    80mm (Standar)
                                </button>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-200/60 transition-all"
                        aria-label="Tutup"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Receipt Preview Body */}
                <div className="p-5 overflow-y-auto flex-1 bg-slate-100/60 flex justify-center">
                    <div
                        ref={receiptRef}
                        className="w-full bg-white border border-slate-200/80 shadow-md rounded-2xl p-5 font-mono text-xs text-slate-800"
                        style={{ maxWidth: paperWidth === "58mm" ? "280px" : "360px" }}
                    >
                        {/* Store Header */}
                        <div className="text-center pb-3 border-b border-dashed border-slate-300">
                            <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold mx-auto flex items-center justify-center text-sm mb-1.5">
                                AM
                            </div>
                            <p className="font-bold text-sm tracking-tight text-slate-900">{storeInfo.name}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{storeInfo.address}</p>
                            <p className="text-[10px] text-slate-500">Telp: {storeInfo.phone}</p>
                        </div>

                        {/* Invoice Metadata */}
                        <div className="py-2.5 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">No. Invoice</span>
                                <span className="font-bold text-slate-900">{receiptData.invoiceNo}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">Tanggal</span>
                                <span className="text-slate-700">{receiptData.date}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-400">Kasir</span>
                                <span className="text-slate-800 font-medium">{receiptData.cashierName}</span>
                            </div>
                            {receiptData.customerName && (
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-400">Pelanggan</span>
                                    <span className="text-slate-800 font-medium">{receiptData.customerName}</span>
                                </div>
                            )}
                        </div>

                        {/* Items Purchased */}
                        <div className="py-2.5 border-b border-dashed border-slate-300 space-y-2">
                            {receiptData.items.map((item, index) => (
                                <div key={index} className="space-y-0.5">
                                    <p className="font-semibold text-slate-900 leading-tight">{item.name}</p>
                                    <div className="flex justify-between text-slate-500 text-[11px]">
                                        <span>{item.qty} {item.unit} x Rp {item.price.toLocaleString("id-ID")}</span>
                                        <span className="font-semibold text-slate-900">Rp {item.subtotal.toLocaleString("id-ID")}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Financial Totals */}
                        <div className="pt-2.5 space-y-1.5 text-[11px]">
                            <div className="flex justify-between items-center text-slate-500">
                                <span>Subtotal</span>
                                <span>Rp {receiptData.subtotal.toLocaleString("id-ID")}</span>
                            </div>
                            {receiptData.tax > 0 && (
                                <div className="flex justify-between items-center text-slate-500">
                                    <span>PPN 11%</span>
                                    <span>Rp {receiptData.tax.toLocaleString("id-ID")}</span>
                                </div>
                            )}
                            {receiptData.discount > 0 && (
                                <div className="flex justify-between items-center text-emerald-600 font-medium">
                                    <span>Diskon</span>
                                    <span>- Rp {receiptData.discount.toLocaleString("id-ID")}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center font-bold text-sm pt-2 border-t border-slate-200 text-slate-900">
                                <span>TOTAL</span>
                                <span className="text-orange-600 font-mono text-base">Rp {receiptData.total.toLocaleString("id-ID")}</span>
                            </div>
                            <div className="flex justify-between items-center text-slate-600 pt-1">
                                <span>Bayar ({receiptData.paymentMethod})</span>
                                <span className="font-mono">Rp {receiptData.cash.toLocaleString("id-ID")}</span>
                            </div>
                            {receiptData.change > 0 && (
                                <div className="flex justify-between items-center font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                                    <span>Kembalian</span>
                                    <span className="font-mono">Rp {receiptData.change.toLocaleString("id-ID")}</span>
                                </div>
                            )}
                        </div>

                        {/* Receipt Footer & Barcode simulation */}
                        <div className="pt-4 mt-2 border-t border-dashed border-slate-300 text-center text-[10px] text-slate-400 space-y-1">
                            <p className="font-medium text-slate-600">Terima kasih atas kunjungan Anda!</p>
                            <p>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan tanpa nota resmi.</p>
                            <div className="pt-2 flex justify-center">
                                <div className="inline-block bg-slate-900 px-3 py-1 rounded text-white tracking-widest text-[9px] font-mono">
                                    * {receiptData.invoiceNo} *
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="p-4 border-t border-slate-100 bg-white flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-all text-xs"
                    >
                        Tutup (Selesai)
                    </button>
                    <button
                        onClick={handlePrint}
                        className="flex-1 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] text-xs"
                    >
                        <Printer className="h-4 w-4" />
                        Cetak Struk Thermal
                    </button>
                </div>
            </div>
        </div>
    );
}
