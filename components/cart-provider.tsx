'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import type { Product } from '@/lib/products';

const cartProductSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  category: z.string(),
  price: z.number().finite().nonnegative(),
  description: z.string(),
  color: z.string(),
  pattern: z.string(),
  fabric: z.string(),
  wearInstructions: z.string(),
  careInstructions: z.string(),
  tags: z.array(z.string()),
  image: z.string(),
  inStock: z.boolean(),
  compareAt: z.number().finite().nonnegative().optional(),
  badge: z.string().optional(),
});

const cartSchema = z.array(z.object({
  id: z.string().min(1),
  qty: z.number().int().min(1).max(10),
  product: cartProductSchema,
})).max(50);

export type CartItem = { id: string; qty: number; product: Product };

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (product: Product) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  storageError: string;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'zaira-modesty-cart-v2';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [storageError, setStorageError] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = cartSchema.safeParse(JSON.parse(saved));
        if (parsed.success) setItems(parsed.data);
        else setStorageError('Your saved bag could not be read. You can start a fresh bag.');
      }
    } catch (error) {
      console.error('Could not read the saved shopping bag.', error);
      setStorageError('Your saved bag could not be read. You can start a fresh bag.');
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

  const addItem = useCallback((product: Product) => {
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) => item.id === product.id
          ? { ...item, product, qty: Math.min(item.qty + 1, 10) }
          : item);
      }
      if (current.length >= 50) {
        setStorageError('Your bag has reached its item limit.');
        return current;
      }
      return [...current, { id: product.id, qty: 1, product }];
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return;
    setItems((current) => current.map((item) => item.id === id ? { ...item, qty: quantity } : item));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const value = useMemo(() => ({
    items,
    count: items.reduce((total, item) => total + item.qty, 0),
    subtotal: items.reduce((total, item) => total + item.product.price * item.qty, 0),
    addItem, removeItem, setQuantity, clearCart, storageError,
  }), [items, addItem, removeItem, setQuantity, clearCart, storageError]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider.');
  return context;
}
