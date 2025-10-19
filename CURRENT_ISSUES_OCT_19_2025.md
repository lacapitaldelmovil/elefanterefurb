# Problemas Actuales del Sistema - 19 de Octubre 2025

## 🐛 Problemas Identificados

### 1. Productos No Cargan en Admin Panel
**Síntoma:** Error "Error al cargar productos" en el panel de administración

**Causa:** Desincronización entre el esquema del código y la base de datos
- El código espera columnas como `price_eur`, `original_price_eur`, etc.
- La base de datos podría no tener estas columnas o tener nombres diferentes

**Evidencia:**
```
❌ Error: column "price_eur" does not exist
```

### 2. Pérdida de Productos
**Síntoma:** Solo hay 33 productos cuando antes había 300+

**Evidencia:**
```sql
Total productos: 33
Más antiguo: 2025-10-05T20:19:44.997Z
Más reciente: 2025-10-05T20:19:44.997Z
```

**Análisis:** Todos los productos fueron creados el mismo día (5 de octubre). Los 300+ productos anteriores se perdieron.

**Posibles causas:**
- Reset de la base de datos
- Migración fallida
- Seed que sobrescribió los datos

### 3. Endpoints de Admin No Muestran Datos
**Síntoma:** Las pestañas de Productos, Órdenes, Usuarios, Trade-ins aparecen vacías

**Verificado:**
- ✅ Login funciona correctamente
- ✅ Usuario tiene `isAdmin: true`
- ✅ Usuario tiene `role: "admin"`
- ❌ Endpoints `/api/admin/*` fallan o no retornan datos

**Posible causa:** El problema de schema afecta las queries a la base de datos

## 🔧 Soluciones

### Opción 1: Sincronizar Schema (RECOMENDADA)

**Ejecutar:**
```bash
npm run db:push
```

**Qué hace:**
- Sincroniza el esquema de `shared/schema.ts` con la base de datos PostgreSQL
- Añade las columnas faltantes
- Modifica las columnas existentes si es necesario
- **⚠️ ADVERTENCIA:** Podría eliminar datos si hay conflictos

**Antes de ejecutar:**
1. Hacer backup de la base de datos
2. Revisar los cambios que se aplicarán

### Opción 2: Verificar y Arreglar Manualmente

**Paso 1: Verificar columnas actuales**
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'products' 
ORDER BY ordinal_position;
```

**Paso 2: Añadir columnas faltantes manualmente**
```sql
-- Añadir price_eur si no existe
ALTER TABLE products ADD COLUMN IF NOT EXISTS price_eur DECIMAL(10,2) DEFAULT 0;

-- Añadir otras columnas del schema
ALTER TABLE products ADD COLUMN IF NOT EXISTS price_mxn DECIMAL(10,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price_eur DECIMAL(10,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price_mxn DECIMAL(10,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER DEFAULT 5;
```

### Opción 3: Re-seed la Base de Datos

Si decides empezar de cero (perderás los 33 productos actuales):

**Paso 1: Limpiar productos**
```sql
TRUNCATE TABLE products CASCADE;
```

**Paso 2: Ejecutar push de schema**
```bash
npm run db:push
```

**Paso 3: Seed con datos de prueba**
```bash
# Crear un script de seed con productos
node seed-products.cjs
```

## 📊 Estado Actual del Sistema

### Base de Datos
- ✅ Conectada y funcionando
- ✅ Usuarios: 4 (3 admins + 1 reciente)
- ⚠️  Productos: 33 (debería haber 300+)
- ❌ Schema desincronizado

### Autenticación
- ✅ Login funciona
- ✅ Registro funciona
- ✅ Sesiones funcionan
- ✅ Rutas protegidas funcionan
- ✅ Redirección a /admin funciona

### Admin Panel
- ✅ Acceso funciona (con admin@refurbswap.com)
- ❌ Productos no cargan
- ❌ Órdenes no cargan
- ❌ Usuarios no cargan
- ❌ Trade-ins no cargan

## 🎯 Recomendación Inmediata

### Plan de Acción:

1. **Hacer backup de la base de datos** (si es importante mantener los 33 productos)
   ```bash
   # Si usas Neon o similar, hacer snapshot desde su dashboard
   ```

2. **Ejecutar db:push para sincronizar schema**
   ```bash
   npm run db:push
   ```

3. **Verificar que los productos cargan**
   ```bash
   node check-products.cjs
   ```

4. **Probar el admin panel**
   - Login en http://localhost:5000/auth
   - Navegar a http://localhost:5000/admin
   - Verificar que todas las pestañas muestran datos

5. **Si los productos se perdieron, importar backup o re-seed**

## 🚨 Sobre los 300+ Productos Perdidos

Los productos fueron creados todos el 5 de octubre y ahora solo quedan 33. Esto indica que:

1. Hubo un reset de la base de datos
2. O se ejecutó un seed que sobrescribió los datos
3. O hubo una migración que falló

**Para recuperar los productos:**
- ¿Hay un backup de la base de datos del 5 de octubre o posterior?
- ¿Hay un archivo CSV o JSON con los 300+ productos?
- ¿Los productos estaban en MemStorage y se perdieron al reiniciar?

## 📝 Scripts de Utilidad Creados

1. `check-admins.cjs` - Listar usuarios admin
2. `create-admin.cjs` - Crear usuario admin
3. `test-admin-login.cjs` - Probar login admin
4. `check-products.cjs` - Verificar productos en BD
5. `test-auth-flow.cjs` - Probar flujo completo de auth

## 🔗 Credenciales de Admin

- **Email:** admin@refurbswap.com
- **Contraseña:** Admin123!
- **Panel:** http://localhost:5000/admin

---

**Fecha:** 19 de Octubre 2025  
**Estado:** Requiere acción - Schema desincronizado  
**Prioridad:** Alta - El admin panel no funciona correctamente
