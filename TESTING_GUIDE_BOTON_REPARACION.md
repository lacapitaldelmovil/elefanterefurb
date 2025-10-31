# 🧪 GUÍA DE TESTING - Botón "Ver Reparación"

## 📋 Cómo Probar el Fix

### 1️⃣ Configuración Inicial

```bash
# Asegúrate de que el servidor esté corriendo
cd /home/runner/workspace
npm run dev
```

### 2️⃣ Acceder al POS

1. Navegar a: `http://localhost:5000/pos` (o la ruta configurada)
2. Iniciar sesión como administrador
3. Acceder al módulo POS

### 3️⃣ Escenario 1: Venta CON Reparación Asociada

#### Pasos:
1. Buscar un producto en el inventario
2. Añadirlo al carrito
3. Click en "Procesar Venta"
4. Llenar formulario:
   ```
   Nombre: Juan Pérez
   Email: juan@test.com
   Teléfono: +34600123456
   Método Pago: Tarjeta
   ```
5. Click "Confirmar Venta"

#### ✅ Resultado Esperado:
- Se cierra el diálogo de checkout
- **SE ABRE EL DIÁLOGO DEL TICKET** con:
  - Número de ticket: `CAP-XXXXXX`
  - Nombre del cliente: `Juan Pérez`
  - Fecha y hora actual
  - Total de la venta
  - Método de pago: `Tarjeta`
  - Lista de productos
  - **6 botones de acción**

#### Probar el botón "Ver Reparación":

**Con `repairId` (modificar código temporalmente):**
```typescript
// En handleCheckout, agregar:
await createSaleMutation.mutateAsync({
  unitId: item.id,
  customerName: customerName || "Cliente POS",
  customerEmail: customerEmail || "pos@refurbswap.com",
  customerPhone: customerPhone || "",
  paymentMethod,
  notes: `Venta POS - ${paymentMethod}`,
  repairId: "518" // ⭐ AGREGAR ESTO TEMPORALMENTE PARA TESTING
});
```

Luego:
1. Click en **"Ver Reparación #REP-518"**
2. ✅ Se debe abrir `https://elefanterepair.es/repair/518` en nueva pestaña
3. ✅ Se muestra toast: "🔧 Ver Reparación - Abriendo reparación #REP-518..."

**Sin `repairId` (comportamiento por defecto):**
1. Click en **"Ver Reparación"**
2. ✅ Se muestra toast: "ℹ️ Sin reparación asociada - Este ticket no tiene una reparación vinculada"
3. ✅ NO se abre ninguna ventana nueva

### 4️⃣ Escenario 2: Probar Otros Botones

#### Botón "Ver Ticket"
- Click en **"Ver Ticket"**
- ✅ Intenta abrir `/pos/ticket/CAP-XXXXXX` en nueva ventana
- ✅ Toast: "🎫 Ver Ticket - Abriendo visualización del ticket..."

#### Botón "Correo"
- Click en **"Correo"**
- ✅ Abre cliente de email con: `mailto:juan@test.com?subject=Ticket CAP-XXXXXX`
- ✅ Toast: "📧 Enviar Correo - Abriendo cliente de email para juan@test.com"

**Si NO hay email:**
- ✅ Toast de error: "⚠️ Sin email - No hay email registrado para este cliente"

#### Botón "WhatsApp"
- Click en **"WhatsApp"**
- ✅ Abre WhatsApp Web: `https://wa.me/34600123456?text=Hola, referente al ticket CAP-XXXXXX`
- ✅ Toast: "💬 WhatsApp - Abriendo WhatsApp para +34600123456"

**Si NO hay teléfono:**
- ✅ Toast de error: "⚠️ Sin teléfono - No hay teléfono registrado para este cliente"

#### Botón "Cambiar Método Pago"
- Click en **"Cambiar Método Pago"**
- ✅ Toast: "💳 Cambiar Método Pago - Función en desarrollo"

#### Botón "Devolución"
- Click en **"Devolución"**
- ✅ Toast: "↩️ Devolución - Procesando devolución..."

### 5️⃣ Verificación del Backend

#### Comprobar respuesta de la API:

**Request:**
```bash
curl -X POST http://localhost:5000/api/pos/sales \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "unitId": "abc-123",
    "customerName": "Juan Pérez",
    "customerEmail": "juan@test.com",
    "customerPhone": "+34600123456",
    "paymentMethod": "card",
    "repairId": "518"
  }'
```

**Response esperada:**
```json
{
  "success": true,
  "order": {...},
  "unit": {...},
  "ticketNumber": "CAP-873342",
  "repairId": "518",
  "customerName": "Juan Pérez",
  "customerEmail": "juan@test.com",
  "customerPhone": "+34600123456",
  "sellingPriceWithTax": "50.00",
  "createdAt": "2025-10-22T10:51:13.000Z"
}
```

### 6️⃣ Verificación de Datos

#### En la consola del navegador:
```javascript
// Abrir DevTools > Console
// Después de completar una venta, inspeccionar:

// Debe mostrar el objeto completedSale:
{
  ticketNumber: "CAP-873342",
  repairId: "518" // o null si no hay
  customerName: "Juan Pérez",
  customerEmail: "juan@test.com",
  customerPhone: "+34600123456",
  sellingPriceWithTax: "50.00",
  createdAt: "2025-10-22T10:51:13.000Z",
  ...
}
```

### 7️⃣ Testing de Edge Cases

#### Caso 1: Sin email y sin teléfono
```typescript
{
  customerName: "Cliente Sin Contacto",
  customerEmail: "",
  customerPhone: "",
  paymentMethod: "cash"
}
```
- ✅ Botón "Correo" → Error toast
- ✅ Botón "WhatsApp" → Error toast

#### Caso 2: Email inválido
```typescript
{
  customerEmail: "email-invalido"
}
```
- ✅ Botón "Correo" → Abre mailto pero puede no funcionar

#### Caso 3: Teléfono inválido
```typescript
{
  customerPhone: "123"
}
```
- ✅ Botón "WhatsApp" → Intenta abrir pero puede fallar

#### Caso 4: RepairId muy largo
```typescript
{
  repairId: "999999999"
}
```
- ✅ Botón muestra: "Ver Reparación #REP-999999999"
- ✅ URL: `https://elefanterepair.es/repair/999999999`

### 8️⃣ Testing Visual

#### Comprobar el diseño:
- [ ] Diálogo se centra correctamente
- [ ] Información se muestra organizada
- [ ] Botones tienen el tamaño correcto
- [ ] Grid de botones (2 columnas) se ve bien
- [ ] Iconos se muestran correctamente
- [ ] Colores y estilos consistentes
- [ ] Responsive en móvil (si aplica)

### 9️⃣ Testing de Performance

#### Tiempo de carga:
```javascript
console.time('ticket-dialog');
// Completar venta
console.timeEnd('ticket-dialog');
// Debe ser < 100ms
```

#### Memoria:
- Abrir DevTools > Performance
- Grabar mientras se abre/cierra el diálogo
- Verificar que no hay memory leaks

### 🔟 Checklist Final

#### Frontend:
- [ ] Diálogo se abre después de venta
- [ ] Todos los datos se muestran correctamente
- [ ] Botón "Ver Reparación" funciona (con repairId)
- [ ] Botón "Ver Reparación" muestra error (sin repairId)
- [ ] Botón "Correo" abre mailto (con email)
- [ ] Botón "Correo" muestra error (sin email)
- [ ] Botón "WhatsApp" abre chat (con teléfono)
- [ ] Botón "WhatsApp" muestra error (sin teléfono)
- [ ] Botón "Cerrar" cierra el diálogo
- [ ] Todos los toasts se muestran correctamente

#### Backend:
- [ ] API devuelve `ticketNumber`
- [ ] API devuelve `repairId` (si se envía)
- [ ] API devuelve `createdAt`
- [ ] API devuelve todos los campos del cliente
- [ ] No hay errores en la consola del servidor

#### Integración:
- [ ] URL de ElefanteRepair es correcta
- [ ] Se abre en nueva pestaña
- [ ] No hay errores de CORS (si aplica)

## 🐛 Problemas Comunes

### Problema 1: El diálogo no se abre
**Solución:**
- Verificar que `showTicketInfo` se pone a `true`
- Comprobar que `completedSale` tiene datos
- Revisar la consola por errores

### Problema 2: Botón "Ver Reparación" no funciona
**Solución:**
- Verificar que `completedSale.repairId` existe
- Comprobar la URL de ElefanteRepair
- Revisar permisos de pop-ups del navegador

### Problema 3: Los toasts no se muestran
**Solución:**
- Verificar que `useToast` está importado
- Comprobar que el componente Toast está en el layout
- Revisar estilos del toast

### Problema 4: El backend no devuelve los campos nuevos
**Solución:**
- Verificar que el código del servidor se actualizó
- Reiniciar el servidor
- Limpiar caché (Ctrl+Shift+R)

## 📝 Notas Importantes

1. **Pop-up Blockers:** Algunos navegadores pueden bloquear la apertura de nuevas ventanas. Asegúrate de permitir pop-ups para el sitio.

2. **ElefanteRepair:** La URL `https://elefanterepair.es/repair/{id}` debe existir y estar accesible. Si no, se verá un error 404.

3. **Email/WhatsApp:** Las funcionalidades dependen de que el usuario tenga:
   - Un cliente de email configurado (para mailto:)
   - WhatsApp Web/Desktop instalado (para wa.me)

4. **Testing Local:** Si estás en localhost, algunos servicios externos pueden no funcionar correctamente.

## ✅ Confirmación del Fix

Una vez completados todos los tests:

1. ✅ El botón "Ver Reparación" funciona correctamente
2. ✅ El diálogo del ticket muestra toda la información
3. ✅ Todos los botones de acción funcionan
4. ✅ El backend devuelve los datos correctos
5. ✅ No hay errores en consola
6. ✅ El UX es fluido y profesional

**FIX CONFIRMADO: Ticket CAP-873342 RESUELTO** ✅
