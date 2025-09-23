import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product } from '@shared/schema';

interface ComparisonStore {
  comparisonProducts: Product[];
  isDrawerOpen: boolean;
  addToComparison: (product: Product) => void;
  removeFromComparison: (productId: string) => void;
  clearComparison: () => void;
  isInComparison: (productId: string) => boolean;
  canAddToComparison: () => boolean;
  getComparisonCount: () => number;
  toggleDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
}

export const useComparisonStore = create<ComparisonStore>()(
  persist(
    (set, get) => ({
      comparisonProducts: [],
      isDrawerOpen: false,
      
      addToComparison: (product: Product) => {
        const { comparisonProducts, canAddToComparison, isInComparison } = get();
        
        // Don't add if already in comparison or if at max capacity
        if (isInComparison(product.id) || !canAddToComparison()) {
          return;
        }
        
        set({
          comparisonProducts: [...comparisonProducts, product]
        });
      },

      removeFromComparison: (productId: string) => {
        const { comparisonProducts } = get();
        set({
          comparisonProducts: comparisonProducts.filter(product => product.id !== productId)
        });
      },

      clearComparison: () => {
        set({ comparisonProducts: [] });
      },

      isInComparison: (productId: string) => {
        const { comparisonProducts } = get();
        return comparisonProducts.some(product => product.id === productId);
      },

      canAddToComparison: () => {
        const { comparisonProducts } = get();
        return comparisonProducts.length < 3; // Maximum 3 products for comparison
      },

      getComparisonCount: () => {
        const { comparisonProducts } = get();
        return comparisonProducts.length;
      },

      toggleDrawer: () => {
        set(state => ({ isDrawerOpen: !state.isDrawerOpen }));
      },

      setDrawerOpen: (open: boolean) => {
        set({ isDrawerOpen: open });
      },
    }),
    {
      name: 'comparison-storage',
      // Only persist the comparison products, not the drawer state
      partialize: (state) => ({
        comparisonProducts: state.comparisonProducts,
      }),
    }
  )
);