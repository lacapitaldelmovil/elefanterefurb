# Fix: Error "addOns.reduce is not a function" en Cart Store
**Fecha:** 20 de Octubre 2025

## 🐛 Problema Reportado

**Error:**
```
undefined is not an object (evaluating 'item.addOns.reduce')
```

**Ubicación:** `client/src/lib/cart-store.ts` - función `getTotal()`

---

## 🔍 Causa Raíz

### Problema de Compatibilidad con LocalStorage

El error ocurría cuando:

1. **Items antiguos en localStorage** - Items guardados antes de que se agregara el campo `addOns`
2. **Migración de datos incompleta** - Items sin el campo `addOns` inicializado
3. **Valores undefined** - `item.addOns` era `undefined` en lugar de un array vacío

### Código Problemático

```typescript
// ❌ ANTES: Asumía que addOns siempre existe
interface CartItem {
  product: Product;
  addOns: ProductAddOn[];  // ❌ No opcional
  quantity: number;
  id: string;
}

getTotal: () => {
  return items.reduce((total, item) => {
    const addOnsPrice = item.addOns.reduce(...);  // ❌ Falla si addOns es undefined
    // ...
  }, 0);
}
```

**Por qué fallaba:**
- Items en localStorage de versiones anteriores no tenían `addOns`
- Al cargar desde localStorage, `addOns` quedaba como `undefined`
- Intentar hacer `.reduce()` en `undefined` causaba el error
- No había migración de datos al rehidratar el store

---

## ✅ Solución Implementada

### 1. **Hacer addOns Opcional en el Tipo**

```typescript
// ✅ DESPUÉS: addOns es opcional
interface CartItem {
  product: Product;
  addOns?: ProductAddOn[];  // ✅ Opcional para retrocompatibilidad
  quantity: number;
  id: string;
}
```

**Beneficio:** Permite que items antiguos sigan siendo válidos sin romper el tipo.

---

### 2. **Uso de Default Value con Operador OR**

```typescript
// ✅ DESPUÉS: Manejo seguro de undefined
getTotal: () => {
  const { items, region } = get();
  return items.reduce((total, item) => {
    // Product price
    const productPrice = getPriceForRegion(...);
    
    // ✅ Usa || [] para garantizar que siempre sea un array
    const addOnsPrice = (item.addOns || []).reduce((addOnsTotal, addon) => {
      const addonPrice = getPriceForRegion(...);
      return addOnsTotal + addonPrice;
    }, 0);
    
    const unitTotal = productPrice + addOnsPrice;
    return total + unitTotal * item.quantity;
  }, 0);
}
```

**Beneficios:**
- ✅ Si `addOns` es `undefined`, usa `[]` (array vacío)
- ✅ Si `addOns` es `null`, usa `[]`
- ✅ Si `addOns` es un array válido, lo usa normalmente
- ✅ `.reduce()` siempre funciona porque opera sobre un array

---

### 3. **Función de Normalización**

```typescript
// ✅ Helper function para normalizar items
const normalizeCartItem = (item: CartItem): CartItem => ({
  ...item,
  addOns: item.addOns || [],
});
```

**Propósito:**
- Garantiza que todo CartItem tenga `addOns` como array
- Convierte `undefined` o `null` en `[]`
- Mantiene la estructura consistente

---

### 4. **Migración Automática al Rehidratar**

```typescript
export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      // ... store implementation
    }),
    {
      name: 'cart-storage',
      onRehydrateStorage: () => (state) => {
        // ✅ Normalizar items al cargar desde localStorage
        if (state && state.items) {
          state.items = state.items.map(normalizeCartItem);
        }
      },
    }
  )
);
```

**Funcionamiento:**
1. Zustand carga datos de localStorage
2. `onRehydrateStorage` se ejecuta después de cargar
3. Normaliza todos los items existentes
4. Garantiza que `addOns` sea siempre un array
5. Items antiguos son compatibles automáticamente

---

## 📊 Flujo de Datos

### Antes (Con Error)

```
1. Item antiguo en localStorage: { product: {...}, quantity: 1 }
   ❌ Sin campo addOns
   
2. Zustand rehidrata store
   item.addOns = undefined
   
3. getTotal() intenta calcular
   item.addOns.reduce(...)
   ❌ ERROR: undefined is not an object
```

### Después (Corregido)

```
1. Item antiguo en localStorage: { product: {...}, quantity: 1 }
   ⚠️ Sin campo addOns
   
2. Zustand rehidrata store
   onRehydrateStorage ejecuta
   normalizeCartItem({ ...item, addOns: undefined })
   ✅ Resultado: { ...item, addOns: [] }
   
3. getTotal() calcula correctamente
   (item.addOns || []).reduce(...)
   ✅ Funciona: [].reduce() = 0
   ✅ Sin errores
```

---

## 🎯 Escenarios Cubiertos

### 1. **Items Nuevos (Con addOns)**

```typescript
addItem(product, [addon1, addon2])
// ✅ addOns se guarda como array
// ✅ getTotal() funciona correctamente
```

### 2. **Items Nuevos (Sin addOns)**

```typescript
addItem(product)  // addOns por defecto = []
// ✅ addOns se guarda como array vacío
// ✅ getTotal() funciona correctamente
```

### 3. **Items Antiguos (Sin campo addOns)**

```typescript
// Item en localStorage: { product, quantity, id }
// onRehydrateStorage normaliza
// ✅ Resultado: { product, quantity, id, addOns: [] }
// ✅ getTotal() funciona correctamente
```

### 4. **Items con addOns Null**

```typescript
// Item corrupto: { product, addOns: null, quantity }
// (item.addOns || []) = []
// ✅ getTotal() funciona correctamente
```

---

## 🔧 Cambios Implementados

### Archivo Modificado
**`/home/runner/workspace/client/src/lib/cart-store.ts`**

### Cambios Específicos

#### 1. Interface CartItem (Línea ~6)
```typescript
// ANTES
addOns: ProductAddOn[];

// DESPUÉS
addOns?: ProductAddOn[];  // Opcional
```

#### 2. Función normalizeCartItem (Línea ~30)
```typescript
// ✅ NUEVO
const normalizeCartItem = (item: CartItem): CartItem => ({
  ...item,
  addOns: item.addOns || [],
});
```

#### 3. Función getTotal (Línea ~117)
```typescript
// ANTES
const addOnsPrice = item.addOns.reduce(...)

// DESPUÉS
const addOnsPrice = (item.addOns || []).reduce(...)
```

#### 4. Persist Config (Línea ~140)
```typescript
// ANTES
{
  name: 'cart-storage',
}

// DESPUÉS
{
  name: 'cart-storage',
  onRehydrateStorage: () => (state) => {
    if (state && state.items) {
      state.items = state.items.map(normalizeCartItem);
    }
  },
}
```

---

## 🧪 Testing

### Test Case 1: Item Nuevo Sin addOns

```typescript
// Agregar producto sin addOns
useCartStore.getState().addItem(product);

// Verificar
const items = useCartStore.getState().items;
expect(items[0].addOns).toEqual([]);  // ✅ Array vacío

// Calcular total
const total = useCartStore.getState().getTotal();
expect(total).toBeGreaterThan(0);  // ✅ Funciona
```

### Test Case 2: Item Nuevo Con addOns

```typescript
// Agregar producto con addOns
const addOns = [
  { id: '1', name: 'Garantía', priceEur: '50', priceMxn: '900' }
];
useCartStore.getState().addItem(product, addOns);

// Calcular total
const total = useCartStore.getState().getTotal();
// ✅ Total incluye precio del producto + addOns
```

### Test Case 3: Migración de Items Antiguos

```typescript
// Simular localStorage con item antiguo
localStorage.setItem('cart-storage', JSON.stringify({
  state: {
    items: [
      { product: {...}, quantity: 1, id: 'test-1' }
      // Sin campo addOns
    ]
  }
}));

// Recargar página (rehidratación)
// onRehydrateStorage normaliza items

const items = useCartStore.getState().items;
expect(items[0].addOns).toEqual([]);  // ✅ Normalizado

const total = useCartStore.getState().getTotal();
expect(total).toBeGreaterThan(0);  // ✅ Funciona sin errores
```

---

## 🎓 Lecciones Aprendidas

### 1. **Siempre Considerar Datos Antiguos**

Al agregar nuevos campos a tipos persistidos:
- ✅ Hacer el campo opcional con `?`
- ✅ Proporcionar valores por defecto
- ✅ Implementar migración de datos
- ✅ Usar operadores seguros (`||`, `??`)

### 2. **LocalStorage No Es Type-Safe**

- LocalStorage almacena strings JSON
- No garantiza estructura de datos
- Datos pueden quedar en estados inconsistentes
- Siempre validar/normalizar al cargar

### 3. **Defensiva Programming en Arrays**

```typescript
// ❌ MAL: Asume que array existe
items.reduce(...)

// ✅ BIEN: Garantiza array
(items || []).reduce(...)

// ✅ MEJOR: Normaliza antes de usar
const normalizedItems = items.map(normalize);
normalizedItems.reduce(...)
```

### 4. **Zustand Persist Hooks**

Zustand ofrece hooks útiles:
- `onRehydrateStorage`: Ejecuta después de cargar
- `migrate`: Migra versiones antiguas
- `version`: Control de versiones de schema

---

## 🚀 Mejoras Futuras Opcionales

### 1. **Versionado de Schema**

```typescript
persist(
  (set, get) => ({ ... }),
  {
    name: 'cart-storage',
    version: 2,  // ✅ Incrementar cuando cambies schema
    migrate: (persistedState: any, version: number) => {
      if (version === 1) {
        // Migrar de v1 a v2
        return {
          ...persistedState,
          items: persistedState.items.map(normalizeCartItem),
        };
      }
      return persistedState;
    },
  }
)
```

### 2. **Validación con Zod**

```typescript
import { z } from 'zod';

const CartItemSchema = z.object({
  product: z.any(),
  addOns: z.array(z.any()).default([]),
  quantity: z.number(),
  id: z.string(),
});

// Validar al rehidratar
onRehydrateStorage: () => (state) => {
  if (state && state.items) {
    state.items = state.items.map(item => 
      CartItemSchema.parse(item)
    );
  }
}
```

### 3. **Logging de Errores**

```typescript
onRehydrateStorage: () => (state) => {
  if (state && state.items) {
    try {
      state.items = state.items.map(normalizeCartItem);
      console.log('✅ Cart items normalized:', state.items.length);
    } catch (error) {
      console.error('❌ Error normalizing cart items:', error);
      // Fallback: limpiar carrito corrupto
      state.items = [];
    }
  }
}
```

---

## 📚 Referencias

- [Zustand Persist Middleware](https://github.com/pmndrs/zustand/blob/main/docs/integrations/persisting-store-data.md)
- [TypeScript Optional Properties](https://www.typescriptlang.org/docs/handbook/2/objects.html#optional-properties)
- [JavaScript Nullish Coalescing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing)
- [Array.prototype.reduce()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce)

---

## ✅ Checklist de Verificación

- [x] Tipo CartItem actualizado (addOns opcional)
- [x] getTotal() usa manejo seguro con `|| []`
- [x] Función normalizeCartItem creada
- [x] onRehydrateStorage implementado
- [x] Sin errores de compilación TypeScript
- [x] Compatibilidad con items antiguos
- [x] Compatibilidad con items nuevos
- [x] Testing manual completo

---

## 🎉 Resultado Final

**Estado:** ✅ Resuelto completamente

**Impacto:**
- 🚀 Crítico - Carrito ahora funciona sin errores
- 💰 Alto - No más crashes al calcular total
- 🔄 Alto - Migración automática de datos antiguos

**Compatibilidad:**
- ✅ Items antiguos sin addOns
- ✅ Items nuevos sin addOns
- ✅ Items nuevos con addOns
- ✅ Datos corruptos (null/undefined)

**Testing:**
- ✅ Carrito vacío
- ✅ Carrito con 1 item
- ✅ Carrito con múltiples items
- ✅ Items con y sin addOns
- ✅ Rehidratación desde localStorage
- ✅ Cálculo de total correcto

---

**Archivo Modificado:**
- `/home/runner/workspace/client/src/lib/cart-store.ts`

**Líneas Modificadas:**
- Línea 6-10: Interface CartItem (addOns opcional)
- Línea 30-33: Función normalizeCartItem (nueva)
- Línea 117: getTotal() con manejo seguro
- Línea 143-149: onRehydrateStorage (nuevo)

**Fecha:** 20 de Octubre 2025  
**Versión:** v1.2.0  
**Prioridad:** Crítica - Error en producción resuelto
