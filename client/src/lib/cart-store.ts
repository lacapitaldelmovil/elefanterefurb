import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product } from '@shared/schema';
import { getPriceForRegion, type Region } from './i18n';

interface CartItem {
  product: Product;
  quantity: number;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  region: Region; // Añadir región al store
  setRegion: (region: Region) => void;
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  setCartOpen: (open: boolean) => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      region: 'spain' as Region, // Default region
      
      setRegion: (region: Region) => {
        set({ region });
      },
      
      addItem: (product: Product) => {
        const items = get().items;
        const existingItem = items.find(item => item.product.id === product.id);
        
        if (existingItem) {
          set({
            items: items.map(item =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          });
        } else {
          set({ items: [...items, { product, quantity: 1 }] });
        }
      },

      removeItem: (productId: string) => {
        set({
          items: get().items.filter(item => item.product.id !== productId)
        });
      },

      updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.product.id === productId
              ? { ...item, quantity }
              : item
          )
        });
      },

      clearCart: () => {
        set({ items: [] });
      },

      toggleCart: () => {
        set({ isOpen: !get().isOpen });
      },

      setCartOpen: (open: boolean) => {
        set({ isOpen: open });
      },

      getTotal: () => {
        const { items, region } = get();
        return items.reduce((total, item) => {
          // Usar getPriceForRegion para obtener el precio correcto según la región
          const priceEur = parseFloat(item.product.priceEur || item.product.price || '0');
          const priceMxn = item.product.priceMxn ? parseFloat(item.product.priceMxn) : null;
          const unitPrice = getPriceForRegion(priceEur, priceMxn, region);
          return total + unitPrice * item.quantity;
        }, 0);
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: 'cart-storage',
    }
  )
);
