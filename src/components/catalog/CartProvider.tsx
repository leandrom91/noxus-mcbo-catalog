"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Product, ProductVariant } from "@/modules/catalog/domain/types";
import { CartStateSchema, type CartItem, type CartState } from "@/modules/catalog/schemas/cart.schema";

const STORAGE_KEY = "noxus_mcbo_cart_v1";
const EMPTY_CART: CartState = { version: 1, items: [] };

type Listener = () => void;
const listeners = new Set<Listener>();

let cachedRaw: string | null = null;
let cachedState: CartState = EMPTY_CART;

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readCartFromStorage(): CartState {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedState;
    }

    if (!raw) {
      cachedRaw = null;
      cachedState = EMPTY_CART;
      return cachedState;
    }

    const parsedJson: unknown = JSON.parse(raw);
    const validated = CartStateSchema.safeParse(parsedJson);

    if (!validated.success) {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedState = EMPTY_CART;
      return cachedState;
    }

    cachedRaw = raw;
    cachedState = validated.data;
    return cachedState;
  } catch {
    cachedRaw = null;
    cachedState = EMPTY_CART;
    return cachedState;
  }
}

function writeCartToStorage(nextState: CartState): void {
  const validated = CartStateSchema.safeParse(nextState);
  const safeState = validated.success ? validated.data : EMPTY_CART;
  const serialized = JSON.stringify(safeState);

  cachedRaw = serialized;
  cachedState = safeState;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota / private-browsing errors cleanly
    }
  }

  emitChange();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getServerSnapshot(): CartState {
  return EMPTY_CART;
}

export interface CartContextValue {
  items: readonly CartItem[];
  totalItems: number;
  subtotalCents: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, variant: ProductVariant, quantity: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const cartState = useSyncExternalStore(subscribe, readCartFromStorage, getServerSnapshot);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((product: Product, variant: ProductVariant, quantity: number) => {
    if (variant.stock <= 0 || quantity <= 0) return;

    const current = readCartFromStorage();
    const existingIndex = current.items.findIndex((item) => item.variantId === variant.id);
    const primaryImage = product.images[0] ?? "/images/products/category-accessories.svg";

    if (existingIndex >= 0) {
      const updatedItems = current.items.map((item, idx) => {
        if (idx !== existingIndex) return item;
        const clampedQuantity = Math.min(variant.stock, item.quantity + quantity);
        return {
          ...item,
          quantity: clampedQuantity,
          maxStock: variant.stock,
          unitPriceCents: product.priceCents,
        };
      });
      writeCartToStorage({ version: 1, items: updatedItems });
    } else {
      const clampedQuantity = Math.min(variant.stock, Math.max(1, Math.floor(quantity)));
      const newItem: CartItem = {
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        image: primaryImage,
        variantId: variant.id,
        sku: variant.sku,
        size: variant.size,
        colorName: variant.colorName,
        colorHex: variant.colorHex,
        unitPriceCents: product.priceCents,
        quantity: clampedQuantity,
        maxStock: variant.stock,
      };
      writeCartToStorage({ version: 1, items: [...current.items, newItem] });
    }

    setIsDrawerOpen(true);
  }, []);

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    const current = readCartFromStorage();
    if (quantity <= 0) {
      writeCartToStorage({
        version: 1,
        items: current.items.filter((item) => item.variantId !== variantId),
      });
      return;
    }

    const updatedItems = current.items.map((item) => {
      if (item.variantId !== variantId) return item;
      const clamped = Math.min(item.maxStock, Math.max(1, Math.floor(quantity)));
      return { ...item, quantity: clamped };
    });

    writeCartToStorage({ version: 1, items: updatedItems });
  }, []);

  const removeItem = useCallback((variantId: string) => {
    const current = readCartFromStorage();
    writeCartToStorage({
      version: 1,
      items: current.items.filter((item) => item.variantId !== variantId),
    });
  }, []);

  const clearCart = useCallback(() => {
    writeCartToStorage(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => cartState.items.reduce((sum, item) => sum + item.quantity, 0),
    [cartState.items],
  );

  const subtotalCents = useMemo(
    () => cartState.items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
    [cartState.items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: cartState.items,
      totalItems,
      subtotalCents,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      cartState.items,
      totalItems,
      subtotalCents,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
