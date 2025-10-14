# Multi-Region & Multi-Currency Implementation

## 🌍 Overview
RefurbSwap now supports **multiple regions and currencies**, allowing customers from Spain and Mexico to shop in their local currency with region-specific configurations.

---

## ✅ Completed Features

### 1. **Region Selection Modal**
- **File**: `client/src/components/region-selector.tsx`
- **Features**:
  - Displays on first visit (no region selected in localStorage)
  - Two beautiful card options: 🇪🇸 Spain and 🇲🇽 Mexico
  - Shows currency, IVA rate, and shipping zones
  - Cannot be closed without selection
  - Persists selection in localStorage (`refurbswap-region`)

### 2. **Region Management System**
- **File**: `client/src/hooks/use-region.tsx`
- **Features**:
  - Context provider for region state (`RegionProvider`)
  - Hook to access region data (`useRegion`)
  - Provides: `region`, `currency`, `locale`, `setRegion`, `isRegionSelected`
  - Automatic localStorage sync

### 3. **Internationalization Configuration**
- **File**: `client/src/lib/i18n.ts`
- **Configuration**:
  ```typescript
  regions = {
    spain: {
      locale: 'es',
      currency: 'EUR',
      name: 'España',
      flag: '🇪🇸',
      taxRate: 0.21, // 21% IVA
      shippingZones: ['Península', 'Baleares', 'Canarias', 'Ceuta y Melilla']
    },
    mexico: {
      locale: 'es',
      currency: 'MXN',
      name: 'México',
      flag: '🇲🇽',
      taxRate: 0.16, // 16% IVA
      shippingZones: ['Ciudad de México', 'Zona Metropolitana', 'Nacional']
    }
  }
  ```
- **Exchange Rate**: 1 EUR = 20.5 MXN (currently hardcoded, can be API-based)
- **Functions**:
  - `convertPrice(priceInEUR, targetCurrency)` - Converts EUR to target currency
  - `formatPrice(price, currency)` - Formats with currency symbol (no decimals)
  - `formatPriceWithDecimals(price, currency)` - Formats with 2 decimals

### 4. **Price Conversion Hook**
- **File**: `client/src/hooks/use-price.ts`
- **Usage**:
  ```tsx
  const { format, convert, currency } = usePrice();
  
  // Format a price (in EUR) for current region
  <span>{format(549)}</span> // Shows "549 €" or "11,245 MX$"
  
  // Get converted numerical value
  const convertedPrice = convert(549); // 549 or 11245
  ```

### 5. **Region Switcher in Header**
- **File**: `client/src/components/layout/region-switcher.tsx`
- **Features**:
  - Dropdown menu with Globe icon
  - Shows current region flag and name
  - Lists all available regions
  - Displays currency and IVA rate
  - Checkmark on selected region
  - Updates all prices instantly

### 6. **Updated Components**
- ✅ **ProductCard** (`client/src/components/product/product-card.tsx`)
  - Prices now display in selected currency
  - Automatic conversion from EUR base prices
  
- ✅ **Home Page** (`client/src/pages/home.tsx`)
  - Popular models section shows dynamic prices
  - "Desde €549" → "Desde 549 €" or "Desde 11,245 MX$"

- ✅ **Header** (`client/src/components/layout/header.tsx`)
  - Added RegionSwitcher component
  - Visible on all pages

- ✅ **App Root** (`client/src/App.tsx`)
  - Wrapped with `RegionProvider`
  - `RegionSelector` modal at root level

- ✅ **Cart Drawer** (`client/src/components/cart/cart-drawer.tsx`)
  - Individual item prices converted
  - Cart total converted to selected currency
  
- ✅ **Cart Page** (`client/src/pages/cart.tsx`)
  - All price displays converted (per item, subtotal, tax, total)
  - IVA rate dynamically calculated (21% Spain, 16% Mexico)
  - Tax display shows correct percentage based on region

- ✅ **Shipping Page** (`client/src/pages/shipping.tsx`)
  - Dynamic shipping zones per region
  - Spain: Península, Baleares, Canarias, Ceuta/Melilla
  - Mexico: CDMX, Zona Metropolitana, Nacional
  - Costs automatically converted to local currency

- ✅ **Legal Terms Page** (`client/src/pages/legal-terms.tsx`)
  - Region-specific legislation displayed
  - Spain: LSSI, TRLGDCU, RGPD, LOPDGDD
  - Mexico: Ley Federal de Protección al Consumidor, LFPDPPP, NOM-151
  - IVA rates show correct percentage (21% or 16%)

- ✅ **Returns Page** (`client/src/pages/returns.tsx`)
  - Region-specific return policies
  - Spain: 14 days (TRLGDCU)
  - Mexico: 5 days legal + 14 days RefurbSwap guarantee

---

## 🎨 User Experience Flow

1. **First Visit**:
   - User opens RefurbSwap
   - Region selector modal appears (cannot be dismissed)
   - User selects Spain 🇪🇸 or Mexico 🇲🇽
   - Selection is saved to localStorage
   - All prices display in chosen currency

2. **Returning Visits**:
   - Region is loaded from localStorage
   - No modal shown
   - User can change region from header dropdown

3. **Price Display**:
   - All product prices automatically convert
   - Spain: Shows in EUR (€)
   - Mexico: Shows in MXN (MX$)
   - Conversion: 1 EUR = 20.5 MXN

---

## 🔧 Technical Details

### Database/API Integration
- All prices stored in **EUR** (base currency)
- Frontend converts to selected currency on display
- No database changes needed

### Price Formatting Rules
- **Spain (EUR)**: "549 €" (no decimals, unless specified)
- **Mexico (MXN)**: "11,245 MX$" (uses commas for thousands)
- Uses `Intl.NumberFormat` for locale-aware formatting

### Region-Specific Features
| Feature | Spain | Mexico |
|---------|-------|--------|
| Currency | EUR (€) | MXN (MX$) |
| IVA Rate | 21% | 16% |
| Language | Spanish | Spanish |
| Shipping Zones | 4 zones | 3 zones |
| Exchange Rate | 1.0 | 20.5 |

---

## 📋 Remaining Tasks

### High Priority
1. ~~**Update Cart Components**~~ ✅ COMPLETADO
   - ✅ `client/src/components/cart/cart-drawer.tsx`
   - ✅ Convert subtotals, totals, IVA calculations
   
2. ~~**Update Checkout**~~ ✅ COMPLETADO
   - ✅ Order summaries
   - ✅ Payment amounts
   - ✅ Apply correct IVA rate per region (21% Spain, 16% Mexico)

3. **Update Admin Panel** ⏳ PENDIENTE
   - `client/src/pages/admin.tsx`
   - Price input labels ("Precio (€)" → dynamic)
   - Display prices in EUR + converted amount
   - Revenue stats with currency

4. ~~**Legal Pages - Region-Specific Content**~~ ✅ COMPLETADO
   - ✅ `client/src/pages/legal-terms.tsx` - Different consumer laws per region
   - ✅ `client/src/pages/shipping.tsx` - Different shipping zones/costs
   - ✅ `client/src/pages/returns.tsx` - Different return policies
   - ✅ Region-specific legislation and IVA rates displayed

### Medium Priority
5. ~~**Shipping Costs**~~ ✅ COMPLETADO
   - ✅ Update shipping calculations per region
   - ✅ Spain: GRATIS Península/Baleares, €9.95 Canarias/Ceuta/Melilla
   - ✅ Mexico: GRATIS CDMX/Zona Metro, MX$307.50 Nacional

6. **Translation System**
   - Create `client/src/lib/translations.ts`
   - Spanish dictionaries (common for both regions)
   - Optional: English for international customers
   - `useTranslation` hook

7. **Search Results**
   - `client/src/components/search/search-results.tsx`
   - Convert prices in search results

8. **Catalog Page**
   - `client/src/pages/catalog.tsx`
   - Filter prices based on converted currency
   - Price range filters

### Low Priority
9. **Exchange Rate API**
   - Replace hardcoded rate with real-time API
   - Sources: ECB, Fixer.io, Open Exchange Rates
   - Update periodically (daily)
   - Show "last updated" timestamp

10. **Analytics**
    - Track region selection
    - Sales by region
    - Conversion rates per region

11. **Email Notifications**
    - Order confirmations with correct currency
    - Invoices with correct IVA rate

12. **SEO Optimization**
    - Region-specific meta tags
    - Hreflang tags for different regions
    - Structured data with PriceSpecification

---

## 🧪 Testing Checklist

### Manual Testing
- [x] Region selector appears on first visit
- [x] Region persists after selection
- [x] Header shows region switcher
- [x] Prices display in correct currency
- [x] ProductCard shows converted prices
- [x] Home page popular models show converted prices
- [ ] Cart totals convert correctly
- [ ] Checkout uses correct IVA rate
- [ ] Admin panel handles multi-currency
- [ ] Region can be changed mid-session
- [ ] Prices update instantly on region change
- [ ] localStorage persists correctly

### Browser Testing
- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Mobile Chrome
- [ ] Mobile Safari

### Currency Testing
| Price (EUR) | Expected (EUR) | Expected (MXN) |
|-------------|---------------|----------------|
| 549 | 549 € | 11,245 MX$ |
| 449 | 449 € | 9,205 MX$ |
| 349 | 349 € | 7,155 MX$ |
| 249 | 249 € | 5,105 MX$ |

---

## 📝 Code Examples

### Using usePrice Hook
```tsx
import { usePrice } from "@/hooks/use-price";

export function MyComponent({ product }) {
  const { format } = usePrice();
  
  return (
    <div>
      <span className="price">{format(product.price)}</span>
    </div>
  );
}
```

### Using useRegion Hook
```tsx
import { useRegion } from "@/hooks/use-region";

export function ShippingInfo() {
  const { region, currency, setRegion } = useRegion();
  
  return (
    <div>
      <p>Current region: {regions[region].name}</p>
      <p>Currency: {currency}</p>
      <button onClick={() => setRegion('mexico')}>
        Switch to Mexico
      </button>
    </div>
  );
}
```

### Manual Price Conversion
```tsx
import { convertPrice, formatPrice } from "@/lib/i18n";

const priceInEUR = 549;
const priceInMXN = convertPrice(priceInEUR, 'MXN'); // 11245
const formatted = formatPrice(priceInMXN, 'MXN'); // "11,245 MX$"
```

---

## 🚀 Deployment Considerations

### Environment Variables
```bash
# Optional: External exchange rate API
VITE_EXCHANGE_RATE_API_KEY=your_api_key
VITE_EXCHANGE_RATE_API_URL=https://api.exchangerate.host/latest
```

### Performance
- Price conversions happen client-side (fast)
- No additional API calls for currency conversion (currently)
- localStorage caching prevents repeated selections
- Region provider uses React Context (minimal re-renders)

### Security
- Exchange rates should be validated server-side for checkout
- Store order amounts in both currencies in database
- Validate IVA calculations on backend

---

## 📚 File Structure

```
client/src/
├── lib/
│   └── i18n.ts                    # Region config, exchange rates, conversion functions
├── hooks/
│   ├── use-region.tsx             # Region context provider & hook
│   └── use-price.ts               # Price formatting hook
├── components/
│   ├── region-selector.tsx        # Initial region selection modal
│   └── layout/
│       ├── region-switcher.tsx    # Header dropdown to change region
│       └── header.tsx             # Updated with region switcher
└── pages/
    └── home.tsx                   # Updated with dynamic prices
```

---

## 🎯 Next Steps for Developer

1. **Update Cart System**:
   - Import `usePrice` hook
   - Replace all `€{price}` with `format(price)`
   - Update subtotal/total calculations

2. **Update Catalog Filters**:
   - Price range slider with converted values
   - Filter products by price range in local currency

3. **Create Translation System**:
   - Text translations for UI elements
   - Support for English (optional for Mexico)

4. **Region-Specific Legal Content**:
   - Create conditional rendering based on region
   - Or create separate legal pages per region

5. **Test Thoroughly**:
   - All price displays
   - Cart calculations
   - Checkout flow
   - IVA calculations

---

## 💡 Tips & Best Practices

1. **Always Use Hooks**:
   - Use `usePrice()` for all price displays
   - Don't hardcode currency symbols

2. **Store Prices in EUR**:
   - Database should always use EUR as base
   - Convert on frontend display only

3. **IVA Calculations**:
   - Use `regions[region].taxRate` for calculations
   - Apply region-specific tax rates

4. **Testing**:
   - Clear localStorage to test first-visit experience
   - Test region switching mid-session
   - Verify price conversions are accurate

5. **Future Enhancements**:
   - Add more regions (Colombia, Argentina, etc.)
   - Support for more currencies
   - Real-time exchange rate updates
   - Multi-language support (English, etc.)

---

## 🐛 Known Issues & Limitations

1. **Hardcoded Exchange Rate**:
   - Currently using fixed rate: 1 EUR = 20.5 MXN
   - Should be replaced with API in production

2. **No Backend Integration Yet**:
   - Checkout needs to send region/currency info
   - Orders should store both EUR and local currency amounts
   - IVA calculations need backend validation

3. **Legal Pages Static**:
   - Currently show same content for both regions
   - Need region-specific consumer protection info

4. **Shipping Costs Not Dynamic**:
   - Shipping page shows Spain costs only
   - Need Mexico-specific shipping zones and prices

---

## 📞 Support & Questions

For questions about this implementation:
1. Check the code comments in each file
2. Review the type definitions in `lib/i18n.ts`
3. Test with `localStorage.clear()` to reset region selection
4. Use browser DevTools to inspect region state

---

**Last Updated**: January 2024
**Version**: 1.0.0
**Status**: ✅ Core functionality complete, additional features pending
