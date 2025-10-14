// Internationalization configuration
export type Locale = 'es' | 'en';
export type Currency = 'EUR' | 'MXN';
export type Region = 'spain' | 'mexico';

export interface RegionConfig {
  locale: Locale;
  currency: Currency;
  name: string;
  flag: string;
  taxRate: number; // IVA/IVA rate
  shippingZones: string[];
}

export const regions: Record<Region, RegionConfig> = {
  spain: {
    locale: 'es',
    currency: 'EUR',
    name: 'España',
    flag: '🇪🇸',
    taxRate: 0.21, // 21% IVA
    shippingZones: ['Península', 'Baleares', 'Canarias', 'Ceuta y Melilla'],
  },
  mexico: {
    locale: 'es',
    currency: 'MXN',
    name: 'México',
    flag: '🇲🇽',
    taxRate: 0.16, // 16% IVA
    shippingZones: ['Ciudad de México', 'Zona Metropolitana', 'Nacional'],
  },
};

// Helper function to get price by region
// Products should have priceEUR and priceMXN fields
export function getPriceForRegion(priceEUR: number, priceMXN: number | null, region: Region): number {
  if (region === 'mexico' && priceMXN !== null) {
    return priceMXN;
  }
  return priceEUR;
}

export function formatPrice(price: number, currency: Currency): string {
  const formatted = new Intl.NumberFormat('es', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
  
  return formatted;
}

export function formatPriceWithDecimals(price: number, currency: Currency): string {
  return new Intl.NumberFormat('es', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}
