# 🧪 Guía de Testing - Sistema de Inventario y Financiación
**Fecha:** 21 de Octubre de 2025

## ✅ Pre-requisitos

```bash
# 1. Compilación exitosa
npm run build  # ✅ COMPLETADO

# 2. Aplicar migración de base de datos
npm run db:push

# 3. Iniciar servidor
npm run dev
```

## 📋 Tests Manuales de API

### 1. Financing Endpoints

#### 1.1 Obtener Planes Disponibles
```bash
# Test básico - €1,000
curl -X GET "http://localhost:5000/api/financing/plans?amount=1000" \
  -H "Content-Type: application/json" | jq

# Esperado: Array de planes (3m, 6m, 12m, 18m, 24m)
# Respuesta:
# [
#   { "id": "plan-3m", "name": "3 meses sin intereses", ... },
#   { "id": "plan-6m", "name": "6 meses", ... },
#   ...
# ]
```

```bash
# Test con monto alto - €15,000
curl -X GET "http://localhost:5000/api/financing/plans?amount=15000" \
  -H "Content-Type: application/json" | jq

# Esperado: Solo planes con maxAmount >= 15000 (18m, 24m)
```

```bash
# Test con monto inválido
curl -X GET "http://localhost:5000/api/financing/plans?amount=-100" \
  -H "Content-Type: application/json"

# Esperado: 400 Bad Request - "Valid amount is required"
```

#### 1.2 Calcular Cotización
```bash
# Test plan 12 meses - €1,000
curl -X POST "http://localhost:5000/api/financing/quote" \
  -H "Content-Type: application/json" \
  -d '{
    "totalAmount": 1000,
    "planId": "plan-12m"
  }' | jq

# Esperado:
# {
#   "plan": { "id": "plan-12m", "months": 12, "interestRate": 12, ... },
#   "totalAmount": 1000,
#   "downPayment": 150,      // 15%
#   "financedAmount": 850,
#   "monthlyPayment": 75.69,
#   "totalWithInterest": 908.28,
#   "totalInterest": 58.28
# }
```

```bash
# Test plan 3 meses (sin intereses) - €500
curl -X POST "http://localhost:5000/api/financing/quote" \
  -H "Content-Type: application/json" \
  -d '{
    "totalAmount": 500,
    "planId": "plan-3m"
  }' | jq

# Esperado:
# {
#   "downPayment": 50,        // 10%
#   "financedAmount": 450,
#   "monthlyPayment": 150,    // 450/3
#   "totalInterest": 0        // Sin intereses
# }
```

#### 1.3 Solicitar Financiación (Requiere Autenticación)
```bash
# Primero hacer login para obtener cookie de sesión
curl -X POST "http://localhost:5000/api/login" \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "user@example.com",
    "password": "tu_password"
  }'

# Luego solicitar financiación
curl -X POST "http://localhost:5000/api/financing/apply" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "planId": "plan-12m",
    "totalAmount": 1000,
    "downPayment": 150,
    "financedAmount": 850,
    "monthlyPayment": 75.69,
    "months": 12,
    "interestRate": 12,
    "totalWithInterest": 908.28,
    "orderId": "order-test-123",
    "monthlyIncome": 2500,
    "employmentStatus": "employed",
    "currentDebts": 300,
    "creditScore": 720
  }' | jq

# Esperado (score alto - aprobación automática):
# {
#   "id": "fin-1729550000000",
#   "status": "approved",        // ✅ Aprobado automáticamente
#   "approvedAt": "2025-10-21T...",
#   "monthlyPayment": 75.69,
#   "adminNotes": "Score automático: 87/100. Aprobado automáticamente"
# }
```

```bash
# Test con datos de bajo score (rechazo)
curl -X POST "http://localhost:5000/api/financing/apply" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "planId": "plan-12m",
    "totalAmount": 1000,
    "downPayment": 150,
    "financedAmount": 850,
    "monthlyPayment": 75.69,
    "months": 12,
    "interestRate": 12,
    "totalWithInterest": 908.28,
    "orderId": "order-test-456",
    "monthlyIncome": 800,          // Bajo
    "employmentStatus": "unemployed", // Desempleado
    "currentDebts": 600,           // Alto
    "creditScore": 350             // Malo
  }' | jq

# Esperado:
# {
#   "status": "pending",  // Requiere revisión manual
#   "adminNotes": "Score automático: 23/100. ..."
# }
```

#### 1.4 Ver Calendario de Pagos
```bash
# Obtener ID de financiación del paso anterior
FINANCING_ID="fin-1729550000000"

curl -X GET "http://localhost:5000/api/financing/${FINANCING_ID}/payments" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq

# Esperado: Array de 12 pagos
# [
#   {
#     "id": "pay-1",
#     "paymentNumber": 1,
#     "dueDate": "2025-11-21",
#     "amount": 75.69,
#     "status": "pending"
#   },
#   ...
# ]
```

#### 1.5 Registrar Pago
```bash
FINANCING_ID="fin-1729550000000"
PAYMENT_ID="pay-1"

curl -X POST "http://localhost:5000/api/financing/${FINANCING_ID}/payments/${PAYMENT_ID}/pay" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "amount": 75.69,
    "paymentMethod": "stripe",
    "transactionId": "pi_test_123456"
  }' | jq

# Esperado:
# {
#   "success": true,
#   "payment": {
#     "id": "pay-1",
#     "status": "paid",
#     "paidAmount": 75.69,
#     "paidAt": "2025-10-21T..."
#   }
# }
```

### 2. Inventory Endpoints

#### 2.1 Consultar Stock Disponible
```bash
# Test con producto existente
curl -X GET "http://localhost:5000/api/products/iphone-14-128gb-midnight/available-stock" \
  -H "Content-Type: application/json" | jq

# Esperado:
# {
#   "productId": "iphone-14-128gb-midnight",
#   "availableStock": 45  // stock físico menos reservas activas
# }
```

#### 2.2 Reservar Stock (Requiere Autenticación)
```bash
curl -X POST "http://localhost:5000/api/orders/order-test-789/reserve-stock" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "items": [
      {
        "productId": "iphone-14-128gb-midnight",
        "quantity": 2
      },
      {
        "productId": "iphone-14-256gb-blue",
        "quantity": 1
      }
    ]
  }' | jq

# Esperado:
# {
#   "reservationId": "order-test-789",
#   "expiresAt": "2025-10-21T12:15:00Z",
#   "expiresIn": 900000  // 15 minutos en ms
# }
```

```bash
# Test con stock insuficiente
curl -X POST "http://localhost:5000/api/orders/order-test-999/reserve-stock" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "items": [
      {
        "productId": "iphone-14-128gb-midnight",
        "quantity": 999
      }
    ]
  }' | jq

# Esperado: 400 Bad Request
# {
#   "error": "Stock insuficiente para iphone-14-128gb-midnight. Disponible: 45, Solicitado: 999"
# }
```

#### 2.3 Confirmar Compra
```bash
curl -X POST "http://localhost:5000/api/orders/order-test-789/confirm-purchase" \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "items": [
      {
        "productId": "iphone-14-128gb-midnight",
        "quantity": 2
      }
    ]
  }' | jq

# Esperado:
# {
#   "success": true,
#   "message": "Purchase confirmed and stock updated"
# }

# Verificar que el stock disminuyó
curl -X GET "http://localhost:5000/api/products/iphone-14-128gb-midnight/available-stock" | jq
# Esperado: availableStock = 43 (45 - 2)
```

#### 2.4 Liberar Reserva (Cancelar Checkout)
```bash
curl -X POST "http://localhost:5000/api/orders/order-test-789/release-reservation" \
  -H "Content-Type: application/json" | jq

# Esperado:
# {
#   "success": true,
#   "message": "Reservation released"
# }

# Verificar que el stock volvió
curl -X GET "http://localhost:5000/api/products/iphone-14-128gb-midnight/available-stock" | jq
# Esperado: availableStock = 45 (de vuelta al original)
```

#### 2.5 Reconciliar Inventario (Requiere Admin)
```bash
# Login como admin
curl -X POST "http://localhost:5000/api/login" \
  -H "Content-Type: application/json" \
  -c admin-cookies.txt \
  -d '{
    "email": "admin@example.com",
    "password": "admin_password"
  }'

# Reconciliar
curl -X POST "http://localhost:5000/api/admin/inventory/reconcile" \
  -H "Content-Type: application/json" \
  -b admin-cookies.txt \
  -d '{
    "updates": [
      {
        "productId": "iphone-14-128gb-midnight",
        "physicalCount": 50,
        "reason": "Conteo físico mensual - Octubre 2025"
      },
      {
        "productId": "iphone-14-256gb-blue",
        "physicalCount": 30,
        "reason": "Recepción de nuevo lote"
      }
    ]
  }' | jq

# Esperado:
# {
#   "success": true,
#   "message": "Inventory reconciled successfully",
#   "reconciled": 2
# }
```

## 🎨 Tests Frontend (Navegador)

### 1. Componente de Financiación

**URL:** http://localhost:5000/cart  
(después de agregar productos al carrito)

#### Test 1: Visualización de Planes
1. Agregar productos al carrito (total ~€1,000)
2. Clic en "Proceder al Checkout"
3. Completar datos de envío
4. **Buscar sección "Financiación"** (si está integrada)
5. Verificar que muestra 5 planes:
   - 3 meses sin intereses
   - 6 meses (9% anual)
   - 12 meses (12% anual)
   - 18 meses (15% anual)
   - 24 meses (18% anual)

#### Test 2: Cálculo de Cotización
1. Seleccionar plan de 12 meses
2. Verificar que aparece:
   - **Enganche:** €150 (15%)
   - **Monto financiado:** €850
   - **Cuota mensual:** ~€75.69
   - **Total a pagar:** ~€1,058.28
   - **Intereses:** ~€58.28

#### Test 3: Solicitud de Financiación
1. Completar formulario:
   - **Ingreso mensual:** €2,500
   - **Situación laboral:** Empleado
   - **Deudas actuales:** €300
   - **Score crediticio:** 720 (opcional)
2. Clic en "Solicitar Financiación"
3. Verificar toast: "¡Financiación Aprobada! 🎉"
4. Ver detalles de aprobación

#### Test 4: Rechazo de Financiación
1. Completar formulario con datos bajos:
   - **Ingreso mensual:** €600
   - **Situación laboral:** Desempleado
   - **Deudas actuales:** €800
   - **Score crediticio:** 300
2. Clic en "Solicitar Financiación"
3. Verificar toast: "Solicitud Rechazada"

#### Test 5: Skip Financiación
1. Clic en "Continuar sin financiación"
2. Verificar que avanza al paso de pago
3. Monto total debe ser el precio completo (no solo enganche)

## 🐛 Tests de Edge Cases

### 1. Expiración de Reservas
```bash
# Reservar stock
curl -X POST "http://localhost:5000/api/orders/order-expire-test/reserve-stock" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": "iphone-14-128gb-midnight", "quantity": 1}]}'

# Esperar 16 minutos (o modificar timeout en inventory-service.ts a 1 min para testing)

# Verificar que el stock volvió
curl -X GET "http://localhost:5000/api/products/iphone-14-128gb-midnight/available-stock" | jq

# Esperado: Stock liberado automáticamente
```

### 2. Reservas Concurrentes
```bash
# Terminal 1: Reservar 44 unidades
curl -X POST "http://localhost:5000/api/orders/order-concurrent-1/reserve-stock" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": "iphone-14-128gb-midnight", "quantity": 44}]}' &

# Terminal 2: Intentar reservar 2 más (debe fallar)
curl -X POST "http://localhost:5000/api/orders/order-concurrent-2/reserve-stock" \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": "iphone-14-128gb-midnight", "quantity": 2}]}'

# Esperado: 400 Bad Request - "Stock insuficiente"
```

### 3. Monto Fuera de Rango
```bash
# Plan que requiere mínimo €200, intentar con €100
curl -X POST "http://localhost:5000/api/financing/quote" \
  -H "Content-Type: application/json" \
  -d '{
    "totalAmount": 100,
    "planId": "plan-12m"
  }'

# Esperado: 400 Bad Request - "El monto está fuera del rango permitido"
```

## 📊 Verificación en Base de Datos

```sql
-- 1. Ver solicitudes de financiación
SELECT id, order_id, user_id, status, total_amount, monthly_payment, created_at
FROM financing_applications
ORDER BY created_at DESC
LIMIT 10;

-- 2. Ver calendario de pagos
SELECT 
  fa.id as financing_id,
  fa.customer_name,
  fp.payment_number,
  fp.due_date,
  fp.amount,
  fp.status,
  fp.paid_at
FROM financing_payments fp
JOIN financing_applications fa ON fp.financing_id = fa.id
WHERE fa.id = 'fin-1729550000000'
ORDER BY fp.payment_number;

-- 3. Ver resumen de financiaciones (usando vista)
SELECT * FROM financing_summary
WHERE status = 'active';

-- 4. Ver movimientos de stock
SELECT product_id, movement_type, quantity, reason, created_at
FROM stock_movements
ORDER BY created_at DESC
LIMIT 20;

-- 5. Verificar stock actual vs reservado
SELECT 
  p.id,
  p.name,
  p.stock_quantity as physical_stock,
  -- Calcular reservas activas (esto sería en tiempo real con Redis)
  p.stock_quantity as available_stock
FROM products p
WHERE p.id LIKE '%iphone-14%';
```

## ✅ Checklist de Testing

### Financing
- [ ] GET /api/financing/plans con diferentes montos
- [ ] POST /api/financing/quote con todos los planes
- [ ] POST /api/financing/apply con datos válidos (aprobación)
- [ ] POST /api/financing/apply con datos inválidos (rechazo)
- [ ] GET /api/financing/:id/payments con autenticación
- [ ] POST /api/financing/:id/payments/:paymentId/pay
- [ ] Verificar cálculos de intereses correctos
- [ ] Verificar sistema de scoring funciona

### Inventory
- [ ] GET /api/products/:id/available-stock
- [ ] POST /api/orders/:id/reserve-stock con stock suficiente
- [ ] POST /api/orders/:id/reserve-stock con stock insuficiente
- [ ] POST /api/orders/:id/confirm-purchase decrementa correctamente
- [ ] POST /api/orders/:id/release-reservation libera correctamente
- [ ] POST /api/admin/inventory/reconcile (requiere admin)
- [ ] Verificar expiración automática de reservas (15 min)
- [ ] Verificar cleanup automático funciona

### Frontend
- [ ] Componente muestra planes correctamente
- [ ] Cotización calcula montos correctos
- [ ] Formulario valida campos requeridos
- [ ] Toast de aprobación aparece
- [ ] Toast de rechazo aparece
- [ ] Skip funciona correctamente
- [ ] Responsive en móvil

### Base de Datos
- [ ] Tabla financing_applications creada
- [ ] Tabla financing_payments creada
- [ ] Vista financing_summary funciona
- [ ] Trigger updated_at funciona
- [ ] Foreign keys funcionan

## 🚨 Errores Comunes y Soluciones

### 1. "Authentication required"
**Problema:** No se envió cookie de sesión  
**Solución:** Usar `-b cookies.txt` en curl o hacer login primero

### 2. "Stock insuficiente"
**Problema:** Producto sin stock o reservado por otro orden  
**Solución:** Verificar stock disponible primero con GET /available-stock

### 3. "El monto está fuera del rango permitido"
**Problema:** Monto menor que minAmount o mayor que maxAmount del plan  
**Solución:** Ver rangos en GET /api/financing/plans

### 4. "Invalid application ID"
**Problema:** ID de financiación no es string (usó parseInt)  
**Solución:** Los IDs son strings, no números

### 5. Compilación falla
**Problema:** Errores de TypeScript  
**Solución:** Ejecutar `npm run build` y revisar errores

## 📈 Métricas a Monitorear

### Performance
- Tiempo de respuesta de /api/financing/plans: < 100ms
- Tiempo de cálculo de cotización: < 200ms
- Tiempo de evaluación crediticia: < 500ms

### Negocio
- Tasa de aprobación de financiaciones
- Monto promedio financiado
- Plazo más solicitado
- Tasa de conversión (solicitudes vs confirmaciones)

### Inventario
- Stock disponible en tiempo real
- Reservas activas promedio
- Reservas expiradas (% de abandonos)
- Precisión de stock (físico vs sistema)

---

**Fecha de creación:** 21 Octubre 2025  
**Última actualización:** 21 Octubre 2025 - 23:59 UTC  
**Versión:** 1.0.0
