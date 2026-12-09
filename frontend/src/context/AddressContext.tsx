import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type { ShippingAddress } from '@shared/types';
import api from '../services/api';
import { useAuth } from './AuthContext';

interface AddressContextType {
  addresses: ShippingAddress[];
  loading: boolean;
  fetchAddresses: () => Promise<void>;
}

const AddressContext = createContext<AddressContextType | undefined>(undefined);

export const AddressProvider = ({ children }: { children: ReactNode }) => {
  const [addresses, setAddresses] = useState<ShippingAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const fetchAddresses = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) {
        setAddresses([]);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get('/shipping-addresses', { signal });
        setAddresses(res.data.data || []);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'CanceledError') return;
        setAddresses([]);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [user]
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchAddresses(controller.signal);
    return () => controller.abort();
  }, [fetchAddresses]);

  const value = useMemo(
    () => ({ addresses, loading, fetchAddresses }),
    [addresses, loading, fetchAddresses]
  );

  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>;
};

// oxlint-disable-next-line react/only-export-components
export const useAddress = () => {
  const context = useContext(AddressContext);
  if (context === undefined) {
    throw new Error('useAddress must be used within an AddressProvider');
  }
  return context;
};
