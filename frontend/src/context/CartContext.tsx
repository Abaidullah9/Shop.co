import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type { Cart } from '@shared/types';
import api from '../services/api';
import { useAuth } from './AuthContext';

interface CartContextType {
  cart: Cart | null;
  loading: boolean;
  addToCart: (variantId: string, quantity: number) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  fetchCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const userId = user?._id ?? null;

  const fetchCart = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await api.get('/carts/cart', { signal });
      setCart(res.data.data);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'CanceledError') return;
      setCart(null);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // Re-fetch cart on mount and whenever auth state changes (login/register merge or logout)
  useEffect(() => {
    const controller = new AbortController();
    void fetchCart(controller.signal);
    return () => controller.abort();
  }, [fetchCart, userId]);

  const addToCart = useCallback(
    async (variantId: string, quantity: number) => {
      await api.post('/carts', { variantId, quantity });
      await fetchCart();
    },
    [fetchCart]
  );

  const updateQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      await api.patch('/carts/item', { variantId, quantity });
      await fetchCart();
    },
    [fetchCart]
  );

  const removeItem = useCallback(
    async (variantId: string) => {
      await api.delete(`/carts/item/${variantId}`);
      await fetchCart();
    },
    [fetchCart]
  );

  const clearCart = useCallback(async () => {
    if (cart?._id) {
      await api.delete(`/carts/${cart._id}`);
      await fetchCart();
    }
  }, [cart?._id, fetchCart]);

  const value = useMemo(
    () => ({ cart, loading, addToCart, updateQuantity, removeItem, clearCart, fetchCart }),
    [cart, loading, addToCart, updateQuantity, removeItem, clearCart, fetchCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

// oxlint-disable-next-line react/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
