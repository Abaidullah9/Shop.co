import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';

interface CartContextType {
  cart: any;
  loading: boolean;
  addToCart: (variantId: string, quantity: number) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  fetchCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchCart = async () => {
    try {
      const res = await api.get('/carts/cart');
      setCart(res.data.data);
    } catch (err) {
      console.error(err);
      setCart(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const addToCart = async (variantId: string, quantity: number) => {
    await api.post('/carts', { variantId, quantity });
    await fetchCart();
  };

  const updateQuantity = async (variantId: string, quantity: number) => {
    await api.patch('/carts/item', { variantId, quantity });
    await fetchCart();
  };

  const removeItem = async (variantId: string) => {
    await api.delete(`/carts/item/${variantId}`);
    await fetchCart();
  };

  const clearCart = async () => {
    if (cart?._id) {
      await api.delete(`/carts/${cart._id}`);
      await fetchCart();
    }
  };

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateQuantity, removeItem, clearCart, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
