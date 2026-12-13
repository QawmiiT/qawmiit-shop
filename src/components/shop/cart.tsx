"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  productId: number;
  variantId?: number | null;
  name: string;
  variantName?: string | null;
  slug: string;
  image?: string;
  price: number;
  qty: number;
  /** Weight in kg per unit, only for "rate by weight" products. */
  kg?: number;
  /** Product ships free. */
  free?: boolean;
  /** Advance to pay per unit (product-wise advance payment). */
  adv?: number;
};

type Ctx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  /** open = show the cart drawer (when enabled). Pass false for "Buy now". */
  add: (i: CartItem, open?: boolean) => void;
  setQty: (productId: number, variantId: number | null | undefined, qty: number) => void;
  remove: (productId: number, variantId: number | null | undefined) => void;
  clear: () => void;
  ready: boolean;
  drawer: boolean;
  setDrawer: (open: boolean) => void;
};

const CartCtx = createContext<Ctx | null>(null);
const KEY = "qit_cart_v1";
const same = (a: CartItem, p: number, v?: number | null) => a.productId === p && (a.variantId ?? null) === (v ?? null);

export function CartProvider({ children, sidebar = false }: { children: React.ReactNode; sidebar?: boolean }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback((i: CartItem, open = true) => {
    setItems((prev) => {
      const ex = prev.find((x) => same(x, i.productId, i.variantId));
      if (ex) return prev.map((x) => (same(x, i.productId, i.variantId) ? { ...x, qty: x.qty + i.qty } : x));
      return [...prev, i];
    });
    if (sidebar && open) setDrawer(true);
  }, [sidebar]);
  const setQty = useCallback((p: number, v: number | null | undefined, qty: number) => {
    setItems((prev) => prev.map((x) => (same(x, p, v) ? { ...x, qty: Math.max(1, qty) } : x)));
  }, []);
  const remove = useCallback((p: number, v: number | null | undefined) => setItems((prev) => prev.filter((x) => !same(x, p, v))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      ready,
      count: items.reduce((a, b) => a + b.qty, 0),
      subtotal: items.reduce((a, b) => a + b.qty * b.price, 0),
      add,
      setQty,
      remove,
      clear,
      drawer,
      setDrawer,
    }),
    [items, ready, add, setQty, remove, clear, drawer],
  );
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}

export function CartCount() {
  const { count } = useCart();
  if (!count) return null;
  return (
    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-accent text-[11px] font-bold text-black grid place-items-center">
      {count}
    </span>
  );
}
