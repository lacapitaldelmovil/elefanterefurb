import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product, ProductAddOn } from '@shared/schema';
import { getPriceForRegion, type Region } from './i18n';

interface CartItem {
  product: Product;
  addOns: ProductAddOn[];
  quantity: number;
  id: string; // Unique ID for cart item (product + addons combination)
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  region: Region;
  setRegion: (region: Region) => void;
  addItem: (product: Product, addOns?: ProductAddOn[]) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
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
      region: 'spain' as Region,
      
      setRegion: (region: Region) => {
        set({ region });
      },
      
      addItem: (product: Product, addOns: ProductAddOn[] = []) => {
        const items = get().items;
        
        // Create unique ID for this combination of product + addons
        const addOnIds = addOns.map(addon => addon.id).sort().join(',');
        const cartItemId = `${product.id}-${addOnIds}`;
        
        const existingItem = items.find(item => item.id === cartItemId);
        
        if (existingItem) {
          set({
            items: items.map(item =>
              item.id === cartItemId
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          });
        } else {
          set({ 
            items: [...items, { 
              id: cartItemId,
              product, 
              addOns, 
              quantity: 1 
            }] 
          });
        }
      },

      removeItem: (cartItemId: string) => {
        set({
          items: get().items.filter(item => item.id !== cartItemId)
        });
      },

      updateQuantity: (cartItemId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(cartItemId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.id === cartItemId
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
          // Product price
          const priceEur = parseFloat(item.product.priceEur || item.product.price || '0');
          const priceMxn = item.product.priceMxn ? parseFloat(item.product.priceMxn) : null;
          const productPrice = getPriceForRegion(priceEur, priceMxn, region);
          
          // Add-ons price
          const addOnsPrice = item.addOns.reduce((addOnsTotal, addon) => {
            const addonPriceEur = parseFloat(addon.priceEur || '0');
            const addonPriceMxn = addon.priceMxn ? parseFloat(addon.priceMxn) : null;
            const addonPrice = getPriceForRegion(addonPriceEur, addonPriceMxn, region);
            return addOnsTotal + addonPrice;
          }, 0);
          
          const unitTotal = productPrice + addOnsPrice;
          return total + unitTotal * item.quantity;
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
