// components/pos/receipt-modal.tsx
"use client";

import { useRef, useState, useEffect } from "react";
import { X, Printer, Download } from "lucide-react";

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

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Struk - ${receiptData.invoiceNo}</title>
          <style>
            body {
              font-family: 'Courier New', monospace;
              font-size: 12px;
              max-width: 300px;
              margin: 0 auto;
              padding: 10px;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            .border-dashed { border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; }
            .flex { display: flex; justify-content: space-between; }
            .mb-1 { margin-bottom: 4px; }
            .mb-2 { margin-bottom: 8px; }
            .text-lg { font-size: 16px; }
            .text-sm { font-size: 11px; }
            @media print {
              body { margin: 0; padding: 5px; }
            }
          </style>
        </head>
        <body>${printContent}</body>
      </html>
    `);

        printWindow.document.close();
        printWindow.print();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200">
                    <h2 className="text-xl font-bold text-slate-900">Struk Pembayaran</h2>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Receipt Content */}
                <div className="p-4">
                    <div
                        ref={receiptRef}
                        className="bg-white border-2 border-slate-200 rounded-lg p-4 font-mono text-sm"
                    >
                        {/* Store Header - Now Dynamic */}
                        <div className="text-center mb-4">
                            <p className="font-bold text-lg">{storeInfo.name}</p>
                            <p className="text-xs text-slate-500">{storeInfo.address}</p>
                            <p className="text-xs text-slate-500">Telp: {storeInfo.phone}</p>
                        </div>

                        {/* Invoice Info */}
                        <div className="border-dashed text-xs space-y-1 mb-2">
                            <div className="flex">
                                <span>No. Invoice:</span>
                                <span className="font-bold">{receiptData.invoiceNo}</span>
                            </div>
                            <div className="flex">
                                <span>Tanggal:</span>
                                <span>{receiptData.date}</span>
                            </div>
                            <div className="flex">
                                <span>Kasir:</span>
                                <span>{receiptData.cashierName}</span>
                            </div>
                            {receiptData.customerName && (
                                <div className="flex">
                                    <span>Pelanggan:</span>
                                    <span>{receiptData.customerName}</span>
                                </div>
                            )}
                        </div>

                        {/* Items */}
                        <div className="border-dashed space-y-2 mb-2">
                            {receiptData.items.map((item, index) => (
                                <div key={index} className="text-xs">
                                    <p className="font-medium">{item.name}</p>
                                    <div className="flex text-slate-600">
                                        <span>{item.qty} x Rp {item.price.toLocaleString("id-ID")}</span>
                                        <span className="font-medium text-slate-900">Rp {item.subtotal.toLocaleString("id-ID")}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Totals */}
                        <div className="border-dashed text-xs space-y-1">
                            <div className="flex">
                                <span>Subtotal:</span>
                                <span>Rp {receiptData.subtotal.toLocaleString("id-ID")}</span>
                            </div>
                            <div className="flex">
                                <span>PPN 11%:</span>
                                <span>Rp {receiptData.tax.toLocaleString("id-ID")}</span>
                            </div>
                            {receiptData.discount > 0 && (
                                <div className="flex text-green-600">
                                    <span>Diskon:</span>
                                    <span>- Rp {receiptData.discount.toLocaleString("id-ID")}</span>
                                </div>
                            )}
                            <div className="flex font-bold text-sm pt-2 border-t border-dashed">
                                <span>TOTAL:</span>
                                <span>Rp {receiptData.total.toLocaleString("id-ID")}</span>
                            </div>
                            <div className="flex">
                                <span>Bayar ({receiptData.paymentMethod}):</span>
                                <span>Rp {receiptData.cash.toLocaleString("id-ID")}</span>
                            </div>
                            {receiptData.change > 0 && (
                                <div className="flex font-bold">
                                    <span>Kembalian:</span>
                                    <span>Rp {receiptData.change.toLocaleString("id-ID")}</span>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-dashed text-center text-xs text-slate-500 mt-4">
                            <p>Terima kasih atas kunjungan Anda!</p>
                            <p>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="p-4 border-t border-slate-200 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-3 bg-slate-200 text-slate-700 rounded-lg font-semibold hover:bg-slate-300"
                    >
                        Tutup
                    </button>
                    <button
                        onClick={handlePrint}
                        className="flex-1 px-4 py-3 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 flex items-center justify-center gap-2"
                    >
                        <Printer className="h-4 w-4" />
                        Cetak Struk
                    </button>
                </div>
            </div>
        </div>
    );
}
