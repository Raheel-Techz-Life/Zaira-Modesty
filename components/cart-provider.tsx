'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import type { Product } from '@/lib/products';

const cartProductSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  category: z.string(),
  kind: z.enum(['hijab', 'accessory', 'hamper']).default('hijab'),
  price: z.number().finite().nonnegative(),
  description: z.string().default(''),
  color: z.string().default(''),
  pattern: z.string().default(''),
  fabric: z.string().default(''),
  wearInstructions: z.string().default(''),
  careInstructions: z.string().default(''),
  tags: z.array(z.string()).default([]),
  image: z.string(),
  gallery: z.array(z.string()).default([]),
  bundleProductIds: z.array(z.string()).default([]),
  inStock: z.boolean().default(true),
  compareAt: z.number().finite().nonnegative().optional(),
  badge: z.string().optional(),
});

const cartSchema = z.array(z.object({
  id: z.string().min(1),
  qty: z.number().int().min(1).max(10),
  product: cartProductSchema,
})).max(50);

export type CartItem = { id: string; qty: number; product: Product };
export type Toast = { id: number; title: string; image?: string };

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  hydrated: boolean;
  addItem: (product: Product, qty?: number) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  storageError: string;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toast: Toast | null;
  dismissToast: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'zaira-modesty-cart-v2';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [storageError, setStorageError] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = cartSchema.safeParse(JSON.parse(saved));
        if (parsed.success) setItems(parsed.data as CartItem[]);
        else window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error('Could not read the saved shopping bag.', error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Could not save the shopping bag.', error);
      setStorageError('Your bag could not be saved in this browser.');
    }
  }, [items, hydrated]);

  const showToast = useCallback((title: string, image?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), title, image });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const addItem = useCallback((product: Product, qty = 1) => {
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => item.id === product.id
          ? { ...item, product, qty: Math.min(item.qty + qty, 10) }
          : item);
      }
      if (current.length >= 50) return current;
      return [...current, { id: product.id, qty: Math.min(qty, 10), product }];
    });
    showToast(`${product.name} added to your bag`, product.image);
  }, [showToast]);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    if (!Number.isInteger(quantity)) return;
    if (quantity < 1) {
      setItems((current) => current.filter((item) => item.id !== id));
      return;
    }
    setItems((current) => current.map((item) => item.id === id ? { ...item, qty: Math.min(quantity, 10) } : item));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const dismissToast = useCallback(() => setToast(null), []);

  const value = useMemo(() => ({
    items,
    count: items.reduce((total, item) => total + item.qty, 0),
    subtotal: items.reduce((total, item) => total + item.product.price * item.qty, 0),
    hydrated, addItem, removeItem, setQuantity, clearCart, storageError,
    drawerOpen, openDrawer, closeDrawer, toast, dismissToast,
  }), [items, hydrated, addItem, removeItem, setQuantity, clearCart, storageError, drawerOpen, openDrawer, closeDrawer, toast, dismissToast]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider.');
  return context;
}
