// lib/pos-store.ts
// Zustand store for POS cart management

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Tax rate configuration - PPN 11% in Indonesia
// TODO: Consider moving to settings/env for dynamic configuration
const TAX_RATE = 0.11;

export type CartItem = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  unitId: string;
  conversionFactor: number;
  price: number;
  qty: number;
  subtotal: number;
  stock: number;
  image: string | null;
};

export type CartState = {
  items: CartItem[];
  customerName: string;
  discount: number;
  isOffline: boolean;

  // Actions
  addItem: (product: {
    id: string;
    name: string;
    sku: string;
    unit: string;
    unitId: string;
    conversionFactor: number;
    price: number;
    stock: number;
    image: string | null;
  }) => void;
  addItemWithQuantity: (product: {
    id: string;
    name: string;
    sku: string;
    unit: string;
    unitId: string;
    conversionFactor: number;
    price: number;
    stock: number;
    image: string | null;
  }, quantity: number) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  setCustomerName: (name: string) => void;
  setDiscount: (amount: number) => void;
  clearCart: () => void;
  setOffline: (status: boolean) => void;

  // Computed
  getSubtotal: () => number;
  getTax: () => number;
  getTotal: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      customerName: '',
      discount: 0,
      isOffline: false,

      addItem: (product) => {
        const items = get().items;
        const existing = items.find(item => item.id === product.id);

        if (existing) {
          set({
            items: items.map(item =>
              item.id === product.id
                ? { ...item, qty: item.qty + 1, subtotal: (item.qty + 1) * item.price }
                : item
            )
          });
        } else {
          const newItem: CartItem = {
            id: product.id,
            name: product.name,
            sku: product.sku,
            unit: product.unit,
            unitId: product.unitId,
            conversionFactor: product.conversionFactor,
            price: product.price,
            qty: 1,
            subtotal: product.price,
            stock: product.stock,
            image: product.image,
          };
          set({ items: [...items, newItem] });
        }
      },

      // Optimized: add item with quantity in single state update
      addItemWithQuantity: (product, quantity) => {
        if (quantity <= 0) return;

        const items = get().items;
        const existing = items.find(item => item.id === product.id);

        if (existing) {
          set({
            items: items.map(item =>
              item.id === product.id
                ? {
                  ...item,
                  qty: item.qty + quantity,
                  subtotal: (item.qty + quantity) * item.price
                }
                : item
            )
          });
        } else {
          const newItem: CartItem = {
            id: product.id,
            name: product.name,
            sku: product.sku,
            unit: product.unit,
            unitId: product.unitId,
            conversionFactor: product.conversionFactor,
            price: product.price,
            qty: quantity,
            subtotal: product.price * quantity,
            stock: product.stock,
            image: product.image,
          };
          set({ items: [...items, newItem] });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter(item => item.id !== id) });
      },

      updateQty: (id, qty) => {
        if (qty <= 0) {
          get().removeItem(id);
          return;
        }
        set({
          items: get().items.map(item =>
            item.id === id
              ? { ...item, qty, subtotal: qty * item.price }
              : item
          )
        });
      },

      setCustomerName: (name) => set({ customerName: name }),

      setDiscount: (amount) => set({ discount: amount }),

      clearCart: () => set({ items: [], customerName: '', discount: 0 }),

      setOffline: (status) => set({ isOffline: status }),

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.subtotal, 0);
      },

      getTax: () => {
        const subtotal = get().getSubtotal();
        return subtotal * TAX_RATE;
      },

      getTotal: () => {
        const subtotal = get().getSubtotal();
        const tax = get().getTax();
        const discount = get().discount;
        return subtotal + tax - discount;
      },
    }),
    {
      name: 'pos-cart-storage',
    }
  )
);
