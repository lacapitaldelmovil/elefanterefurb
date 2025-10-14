# Migración a Sistema de Precios Manuales por Región

## 📋 Resumen de Cambios

El sistema ahora soporta **precios manuales** para cada región (España EUR y México MXN) en lugar de conversión automática.

### ✅ Cambios Completados

1. **Schema de Base de Datos** (`/shared/schema.ts`)
   - ✅ Añadido `priceEur` (EUR - requerido, default 0)
   - ✅ Añadido `priceMxn` (MXN - opcional/nullable)
   - ✅ Añadido `originalPriceEur` (opcional)
   - ✅ Añadido `originalPriceMxn` (opcional)
   - ⚠️  Mantiene `price` para compatibilidad

2. **Core Libraries**
   - ✅ `/client/src/lib/i18n.ts` - Función `getPriceForRegion()`
   - ✅ `/client/src/hooks/use-price.ts` - Simplificado a solo formateo

3. **Componentes Actualizados**
   - ✅ `/client/src/components/product/product-card.tsx` - Usa `getPriceForRegion()`
   - ✅ `/client/src/pages/home.tsx` - Popular models con `priceMxn`
   - ✅ `/client/src/pages/product-detail.tsx` - Precios dinámicos por región
   - ✅ `/client/src/pages/catalog.tsx` - Usa ProductCard (automático)

4. **Admin Panel**
   - ✅ Formulario crear producto: campos separados EUR/MXN
   - ✅ Formulario editar producto: campos separados EUR/MXN
   - ✅ Tabla productos: columnas "Precio EUR" y "Precio MXN"

---

## 🔧 Migración de Base de Datos

### Opción 1: Migración Automática con Drizzle

Si usas Drizzle ORM, ejecuta:

```bash
npm run db:push
```

Esto aplicará automáticamente los cambios del schema.

### Opción 2: Migración Manual SQL

Si prefieres control manual, ejecuta estos comandos SQL:

```sql
-- 1. Agregar nuevas columnas
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS price_eur DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS price_mxn DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS original_price_eur DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS original_price_mxn DECIMAL(10, 2);

-- 2. Migrar datos existentes (price -> price_eur)
UPDATE products 
SET price_eur = CAST(price AS DECIMAL(10, 2))
WHERE price_eur IS NULL OR price_eur = 0;

-- 3. Migrar precio original si existe
UPDATE products 
SET original_price_eur = CAST(original_price AS DECIMAL(10, 2))
WHERE original_price IS NOT NULL 
  AND (original_price_eur IS NULL OR original_price_eur = 0);

-- 4. Hacer price_eur obligatorio con default
ALTER TABLE products 
ALTER COLUMN price_eur SET NOT NULL,
ALTER COLUMN price_eur SET DEFAULT 0;

-- 5. Verificar migración
SELECT 
  id, 
  name, 
  price as old_price, 
  price_eur, 
  price_mxn 
FROM products 
LIMIT 10;
```

---

## 📝 Configuración de Precios en Admin

### Crear Nuevo Producto

1. Ve a Admin Panel → Productos → "Agregar Producto"
2. Completa los campos:
   - **Precio España (EUR €)**: Precio en euros (requerido)
   - **Precio México (MX$)**: Precio en pesos mexicanos (opcional)
   - **Precio Legacy**: Se auto-completa por compatibilidad
3. Si NO especificas precio MXN, se usará el precio EUR para ambas regiones

### Ejemplo de Precios Comerciales

```
iPhone 14 128GB - Grado A
├── Precio España: €549
├── Precio México: $11,999 MXN
└── Beneficio: Precios redondeados y comercialmente atractivos
```

### Lógica de Precios

```typescript
// Función getPriceForRegion()
if (region === 'mexico' && priceMxn !== null) {
  return priceMxn;  // Usa precio manual MXN
}
return priceEur;     // Fallback a EUR
```

---

## 🎯 Ejemplos de Uso en Código

### ProductCard Component

```typescript
import { getPriceForRegion } from "@/lib/i18n";
import { useRegion } from "@/hooks/use-region";
import { usePrice } from "@/hooks/use-price";

const { region } = useRegion();
const { format: formatPrice } = usePrice();

// Calcular precio según región
const productPrice = getPriceForRegion(
  parseFloat(product.priceEur || product.price || '0'),
  product.priceMxn ? parseFloat(product.priceMxn) : null,
  region
);

// Mostrar precio formateado
<span>{formatPrice(productPrice)}</span>
```

### Home Page - Popular Models

```typescript
const popularModels = [
  { 
    id: "iphone-14", 
    name: "iPhone 14", 
    priceEur: 549,      // Precio España
    priceMxn: 11999,    // Precio México
    image: "..."
  }
];

// Uso
const price = getPriceForRegion(model.priceEur, model.priceMxn, region);
<span>Desde {formatPrice(price)}</span>
```

---

## ✅ Checklist de Migración

### Antes de Desplegar

- [ ] Ejecutar migración de base de datos
- [ ] Verificar que productos existentes tienen `priceEur`
- [ ] Probar creación de producto con ambos precios
- [ ] Probar creación de producto solo con EUR (sin MXN)
- [ ] Cambiar región y verificar precios correctos

### Testing por Región

#### España (EUR)
- [ ] Home page muestra precios en EUR
- [ ] Catálogo muestra precios en EUR
- [ ] Detalle de producto en EUR
- [ ] Carrito calcula con IVA 21%
- [ ] Total correcto con símbolo €

#### México (MXN)
- [ ] Home page muestra precios en MXN (si están configurados)
- [ ] Catálogo muestra precios en MXN
- [ ] Detalle de producto en MXN
- [ ] Carrito calcula con IVA 16%
- [ ] Total correcto con símbolo $

### Admin Panel
- [ ] Formulario crear: campos EUR y MXN visibles
- [ ] Formulario editar: campos EUR y MXN visibles
- [ ] Tabla productos: columnas EUR y MXN separadas
- [ ] Editar producto existente carga valores correctos

---

## 🔄 Rollback (Si es necesario)

Si necesitas revertir los cambios:

```sql
-- Los datos antiguos siguen en columna 'price'
-- Solo necesitas restaurar el código anterior

-- NO ejecutes esto a menos que quieras eliminar las columnas nuevas:
-- ALTER TABLE products DROP COLUMN price_eur;
-- ALTER TABLE products DROP COLUMN price_mxn;
```

---

## 📞 Soporte y Preguntas

### ¿Qué pasa si no configuro precio MXN?
El sistema usa automáticamente el precio EUR para México.

### ¿Puedo actualizar precios en lote?
Sí, usa SQL:

```sql
-- Ejemplo: Actualizar precio MXN para todos los iPhone 14
UPDATE products 
SET price_mxn = 11999
WHERE name LIKE '%iPhone 14%' AND storage = '128GB';
```

### ¿Cómo configuro precios de envío?
Los costos de envío están en `/client/src/pages/shipping.tsx` - actualízalos manualmente por región.

---

## 🎉 Ventajas del Sistema Manual

1. **Control Total**: Define precios comercialmente atractivos (ej: $11,999 MXN en vez de $11,245)
2. **Sin Fluctuaciones**: No dependes de tasas de cambio
3. **Estrategia Regional**: Precios diferentes según mercado
4. **Descuentos Locales**: Promociones específicas por país
5. **Precios Psicológicos**: Números redondos y atractivos

---

## 📅 Fecha de Actualización
14 de Octubre, 2025
