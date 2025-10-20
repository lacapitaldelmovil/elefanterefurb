import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Region, Currency, Locale, regions } from '@/lib/i18n';

interface RegionContextType {
  region: Region;
  currency: Currency;
  locale: Locale;
  setRegion: (region: Region) => void;
  isRegionSelected: boolean;
}

const RegionContext = createContext<RegionContextType | undefined>(undefined);

const REGION_STORAGE_KEY = 'refurbswap-region';

export function RegionProvider({ children }: { children: ReactNode }) {
  const [region, setRegionState] = useState<Region | null>(null);
  const [isRegionSelected, setIsRegionSelected] = useState(false);

  useEffect(() => {
    // Check if region is stored in localStorage
    const stored = localStorage.getItem(REGION_STORAGE_KEY);
    if (stored && (stored === 'spain' || stored === 'mexico')) {
      setRegionState(stored);
      setIsRegionSelected(true);
      
      // Sincronizar región inicial con cart store
      import('@/lib/cart-store').then(({ useCartStore }) => {
        useCartStore.getState().setRegion(stored as Region);
      });
    }
  }, []);

  const setRegion = (newRegion: Region) => {
    setRegionState(newRegion);
    setIsRegionSelected(true);
    localStorage.setItem(REGION_STORAGE_KEY, newRegion);
    
    // Sincronizar con cart store
    import('@/lib/cart-store').then(({ useCartStore }) => {
      useCartStore.getState().setRegion(newRegion);
    });
  };

  const config = region ? regions[region] : regions.spain;

  return (
    <RegionContext.Provider
      value={{
        region: region || 'spain',
        currency: config.currency,
        locale: config.locale,
        setRegion,
        isRegionSelected,
      }}
    >
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  const context = useContext(RegionContext);
  if (!context) {
    throw new Error('useRegion must be used within RegionProvider');
  }
  return context;
}
