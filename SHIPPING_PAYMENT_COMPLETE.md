# Sistema de Métodos de Envío y Pago - Documentación Completa

## 📋 Resumen de Implementación

Sistema completo de selección de métodos de envío y pago con configuración por región (España/México), incluyendo panel de administración y servicios de integración con múltiples proveedores de pago.

---

## 🎯 Características Implementadas

### ✅ Backend (Completado)

#### 1. Base de Datos
- **Tabla `shipping_methods`**:
  - Métodos de envío configurables por región
  - Precios en EUR y MXN
  - Tiempo estimado de entrega
  - Orden de visualización
  - Estado activo/inactivo

- **Tabla `payment_methods`**:
  - Métodos de pago configurables por región
  - Soporte para múltiples proveedores (Stripe, PayPal, Conekta, Bizum, Mercado Pago)
  - Comisiones de procesamiento configurables
  - Tipos de pago (tarjeta, monedero, transferencia, efectivo)
  - Estado activo/inactivo

- **Actualización tabla `orders`**:
  - `shipping_method_id`: Relación con método de envío
  - `payment_method_id`: Relación con método de pago
  - `shipping_cost`: Costo de envío aplicado

#### 2. API Endpoints

**Públicos:**
- `GET /api/shipping-methods?region=spain|mexico` - Lista métodos de envío activos
- `GET /api/shipping-methods/:id` - Detalle de método de envío
- `GET /api/payment-methods?region=spain|mexico` - Lista métodos de pago activos
- `GET /api/payment-methods/:id` - Detalle de método de pago

**Admin (requiere autenticación y permisos):**
- `GET /api/admin/shipping-methods` - Lista todos los métodos de envío
- `POST /api/admin/shipping-methods` - Crear método de envío
- `PUT /api/admin/shipping-methods/:id` - Actualizar método de envío
- `DELETE /api/admin/shipping-methods/:id` - Eliminar método de envío
- `GET /api/admin/payment-methods` - Lista todos los métodos de pago
- `POST /api/admin/payment-methods` - Crear método de pago
- `PUT /api/admin/payment-methods/:id` - Actualizar método de pago
- `DELETE /api/admin/payment-methods/:id` - Eliminar método de pago

#### 3. Cálculo de Precios en Órdenes
El endpoint `POST /api/orders` ahora:
- ✅ Calcula automáticamente el costo de envío según el método seleccionado
- ✅ Calcula la comisión de procesamiento de pago
- ✅ Recalcula el IVA sobre subtotal + comisión
- ✅ Total final = Subtotal + Comisión + IVA + Envío

**Fórmula:**
```
Subtotal = Suma de productos
Comisión = Subtotal × processingFee
Base Imponible = Subtotal + Comisión
IVA = Base Imponible × taxRate (21% ES, 16% MX)
Envío = Según método seleccionado
Total = Base Imponible + IVA + Envío
```

#### 4. Servicios de Integración de Pago

**✅ Stripe** (`server/stripe.ts`)
- Ya implementado y funcional
- Soporta tarjetas de crédito/débito
- Multi-moneda (EUR/MXN)

**✅ PayPal** (`server/paypal.ts`)
- Creación de órdenes PayPal
- Captura de pagos
- Reembolsos
- Verificación de webhooks
- Soporte para EUR y MXN

**✅ Conekta** (`server/conekta.ts`)
- Pagos con tarjeta en México
- Pagos en efectivo OXXO
- Generación de referencias OXXO
- Códigos de barras para pago
- Reembolsos

**✅ Mercado Pago** (`server/mercadopago.ts`)
- Preferencias de pago (checkout)
- Múltiples métodos de pago México
- Hasta 12 meses sin intereses
- Webhooks
- Reembolsos

---

### ✅ Frontend (Completado)

#### 1. Componentes de Selección

**`ShippingMethodSelector`** (`client/src/components/cart/shipping-method-selector.tsx`)
- Muestra métodos de envío disponibles para la región
- Interfaz visual con tarjetas seleccionables
- Información de transportista y tiempo estimado
- Precio (gratis o costo)
- Loading states y manejo de errores

**`PaymentMethodSelector`** (`client/src/components/cart/payment-method-selector.tsx`)
- Muestra métodos de pago disponibles para la región
- Iconos por proveedor (Stripe, PayPal, Bizum, OXXO, etc.)
- Muestra comisión de procesamiento calculada
- Información específica por tipo de pago
- Loading states y manejo de errores

#### 2. Flujo de Checkout Actualizado

**`client/src/pages/cart.tsx`**
- ✅ Integración de selectores en formulario de envío
- ✅ Validación antes de continuar (métodos obligatorios)
- ✅ Cálculo reactivo de precios con useMemo
- ✅ Resumen actualizado en tiempo real:
  - Subtotal
  - Comisión de pago (si aplica)
  - IVA (21% o 16%)
  - Costo de envío
  - **Total final**
- ✅ Muestra detalles del método de envío seleccionado

#### 3. Panel de Administración

**`ShippingMethodsManager`** (`client/src/components/admin/shipping-methods-manager.tsx`)
- CRUD completo de métodos de envío
- Diálogo modal para crear/editar
- Formulario con validación:
  - Nombre del método
  - Transportista
  - Región (España/México/Ambas)
  - Tiempo estimado
  - Precios EUR y MXN
  - Orden de visualización
  - Estado activo/inactivo
- Vista de lista con tarjetas informativas
- Acciones de editar/eliminar

**`PaymentMethodsManager`** (`client/src/components/admin/payment-methods-manager.tsx`)
- CRUD completo de métodos de pago
- Diálogo modal para crear/editar
- Formulario con validación:
  - Nombre del método
  - Tipo (tarjeta/monedero/transferencia/efectivo)
  - Proveedor
  - Región
  - Comisión (en decimal: 0.034 = 3.4%)
  - Orden de visualización
  - Estado activo/inactivo
- Vista de lista con tarjetas informativas
- Acciones de editar/eliminar

**Integración en `/admin`:**
- ✅ Nuevas pestañas "Envíos" y "Pagos"
- ✅ Iconos descriptivos (Truck, CreditCard)
- ✅ Grid responsive (6 columnas en móvil, 12 en desktop)

---

## 🗃️ Datos Configurados

### 🇪🇸 España

**Métodos de Envío:**
1. **Correos Express** - 3-5 días laborables - **GRATIS**
2. **SEUR 24h** - 24 horas - **5.90 EUR**

**Métodos de Pago:**
1. **Tarjeta de Crédito/Débito** (Stripe) - Sin comisión
2. **PayPal** - 3.4% + 0.35 EUR
3. **Bizum** - Sin comisión
4. **Transferencia Bancaria** - Sin comisión

### 🇲🇽 México

**Métodos de Envío:**
1. **Fedex Nacional** - 4-7 días - **GRATIS**
2. **DHL Express** - 1-2 días - **150 MXN**

**Métodos de Pago:**
1. **Tarjeta de Crédito/Débito** (Stripe) - Sin comisión
2. **PayPal** - 5.5%
3. **OXXO** (Conekta) - 3%
4. **Mercado Pago** - 4.99%
5. **SPEI** (Transferencia) - Sin comisión

---

## 🔧 Configuración Requerida

### Variables de Entorno

Añade al archivo `.env`:

```bash
# Stripe (ya configurado)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

# PayPal
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret
PAYPAL_MODE=sandbox  # o 'live' para producción

# Conekta (México - OXXO)
CONEKTA_PRIVATE_KEY=key_...
CONEKTA_PUBLIC_KEY=key_public_...
CONEKTA_WEBHOOK_KEY=webhook_key_...

# Mercado Pago (México)
MERCADOPAGO_ACCESS_TOKEN=APP_USR-...
MERCADOPAGO_PUBLIC_KEY=APP_USR-...
MERCADOPAGO_WEBHOOK_SECRET=your_webhook_secret

# URLs
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com
```

---

## 📊 Flujo de Usuario

1. **Agregar productos al carrito**
2. **Ir a checkout** → Validación de stock
3. **Completar información de envío**
4. **Seleccionar método de envío** → Actualiza costo
5. **Seleccionar método de pago** → Actualiza comisión si aplica
6. **Ver resumen actualizado** con todos los costos
7. **Continuar al pago** → Validación de métodos seleccionados
8. **Procesamiento del pago** según proveedor:
   - **Stripe**: Formulario de tarjeta integrado
   - **PayPal**: Redirección a PayPal
   - **OXXO**: Genera referencia y código de barras
   - **Mercado Pago**: Redirección a checkout MP
   - **Bizum/SPEI**: Instrucciones de transferencia

---

## 🚀 Próximos Pasos Sugeridos

### Alta Prioridad
1. ✅ ~~Implementar interfaz de admin~~ → **COMPLETADO**
2. ✅ ~~Crear servicios de integración~~ → **COMPLETADO**
3. ⏳ **Integrar servicios en routes.ts**:
   - Endpoint para iniciar pago con PayPal
   - Endpoint para iniciar pago con Conekta (OXXO)
   - Endpoint para iniciar pago con Mercado Pago
   - Webhooks para cada proveedor

### Media Prioridad
4. ⏳ **Testing de integraciones**:
   - Pruebas con cuentas sandbox
   - Validación de webhooks
   - Manejo de errores

5. ⏳ **UI/UX mejorado**:
   - Componente para mostrar referencia OXXO
   - Componente para estado de pago pendiente
   - Instrucciones de pago por método

### Baja Prioridad
6. ⏳ **Funcionalidades adicionales**:
   - Reembolsos desde admin
   - Reportes de métodos de pago más usados
   - Analytics de abandono por método
   - Notificaciones de pago recibido (OXXO, SPEI)

---

## 📁 Estructura de Archivos

```
server/
  ├── routes.ts              # ✅ Endpoints actualizados
  ├── storage.ts             # ✅ CRUD methods
  ├── stripe.ts              # ✅ Ya existente
  ├── paypal.ts              # ✅ Nuevo
  ├── conekta.ts             # ✅ Nuevo
  └── mercadopago.ts         # ✅ Nuevo

shared/
  └── schema.ts              # ✅ Tablas actualizadas

client/src/
  ├── pages/
  │   ├── cart.tsx           # ✅ Checkout actualizado
  │   └── admin.tsx          # ✅ Nuevas pestañas
  └── components/
      ├── cart/
      │   ├── shipping-method-selector.tsx  # ✅ Nuevo
      │   └── payment-method-selector.tsx   # ✅ Nuevo
      └── admin/
          ├── shipping-methods-manager.tsx  # ✅ Nuevo
          └── payment-methods-manager.tsx   # ✅ Nuevo
```

---

## 🔍 Testing

### Testing Manual

1. **Admin:**
   ```
   1. Ir a /admin
   2. Pestaña "Envíos" → Crear/editar/eliminar métodos
   3. Pestaña "Pagos" → Crear/editar/eliminar métodos
   4. Verificar filtros por región
   ```

2. **Checkout:**
   ```
   1. Agregar productos al carrito
   2. Cambiar región (España ↔ México)
   3. Verificar que métodos cambien
   4. Seleccionar método de envío → Ver precio actualizado
   5. Seleccionar método con comisión → Ver comisión en resumen
   6. Verificar cálculo de total correcto
   ```

---

## 🐛 Solución de Problemas

### "Métodos no aparecen"
- Verificar que estén marcados como `isActive: true`
- Verificar que la región coincida
- Revisar consola del navegador

### "Precios incorrectos"
- Verificar que los precios en DB sean strings válidos
- Revisar cálculo en `cart.tsx` (useMemo)
- Validar parseo de decimales

### "Error al crear orden"
- Verificar que ambos métodos estén seleccionados
- Revisar logs del servidor
- Validar que el método de envío tenga precio para la región

---

## 📞 Contacto y Soporte

Para dudas sobre la implementación:
- Revisar logs del servidor: `npm run dev`
- Revisar consola del navegador (F12)
- Verificar variables de entorno
- Consultar documentación de proveedores:
  - [Stripe Docs](https://stripe.com/docs)
  - [PayPal API](https://developer.paypal.com)
  - [Conekta Docs](https://developers.conekta.com)
  - [Mercado Pago Docs](https://www.mercadopago.com.mx/developers)

---

**Última actualización:** 20 de octubre de 2025
**Versión:** 1.0.0
**Estado:** ✅ Completado (Falta integrar webhooks y testing)
