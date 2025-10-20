# 📦💳 Implementación de Envíos y Métodos de Pago

## ✅ COMPLETADO

### 1. Base de Datos
- ✅ Tabla `shipping_methods` creada
- ✅ Tabla `payment_methods` creada
- ✅ Campos agregados a `orders`:
  - `shipping_method_id`
  - `payment_method_id`
  - `shipping_cost`
- ✅ Datos por defecto insertados:
  - 4 métodos de envío (España + México)
  - 4 métodos de pago (Tarjeta, PayPal, OXXO, Transferencia)
- ✅ Schema TypeScript actualizado en `shared/schema.ts`

---

## 🚧 PENDIENTE DE IMPLEMENTAR

### 2. Backend - API Endpoints (server/routes.ts)

```typescript
// GET /api/shipping-methods?region=spain|mexico
app.get("/api/shipping-methods", async (req, res) => {
  const { region } = req.query;
  const methods = await storage.getShippingMethods(region);
  res.json(methods);
});

// GET /api/payment-methods?region=spain|mexico
app.get("/api/payment-methods", async (req, res) => {
  const { region } = req.query;
  const methods = await storage.getPaymentMethods(region);
  res.json(methods);
});

// Admin endpoints
app.get("/api/admin/shipping-methods", requireAdmin, ...);
app.post("/api/admin/shipping-methods", requireAdmin, ...);
app.put("/api/admin/shipping-methods/:id", requireAdmin, ...);
app.delete("/api/admin/shipping-methods/:id", requireAdmin, ...);

app.get("/api/admin/payment-methods", requireAdmin, ...);
app.post("/api/admin/payment-methods", requireAdmin, ...);
app.put("/api/admin/payment-methods/:id", requireAdmin, ...);
app.delete("/api/admin/payment-methods/:id", requireAdmin, ...);
```

### 3. Backend - Storage Layer (server/storage.ts o server/db.ts)

```typescript
async getShippingMethods(region?: string) {
  if (region) {
    return db.select().from(shippingMethods)
      .where(and(
        eq(shippingMethods.isActive, true),
        or(
          eq(shippingMethods.region, region),
          eq(shippingMethods.region, 'both')
        )
      ))
      .orderBy(shippingMethods.displayOrder);
  }
  return db.select().from(shippingMethods)
    .where(eq(shippingMethods.isActive, true))
    .orderBy(shippingMethods.displayOrder);
}

async getPaymentMethods(region?: string) {
  // Similar implementation
}

async createShippingMethod(data) { ... }
async updateShippingMethod(id, data) { ... }
async deleteShippingMethod(id) { ... }

async createPaymentMethod(data) { ... }
async updatePaymentMethod(id, data) { ... }
async deletePaymentMethod(id) { ... }
```

### 4. Frontend - Cart/Checkout Flow (client/src/pages/cart.tsx)

**Nuevo flujo de pasos:**
1. Cart (carrito)
2. **Shipping Method** (seleccionar paquetería) ⬅️ NUEVO
3. Shipping Info (dirección)
4. **Payment Method** (seleccionar método) ⬅️ NUEVO
5. Payment (Stripe/PayPal/OXXO según selección)
6. Success

**Componentes a crear:**

```tsx
// client/src/components/cart/shipping-method-selector.tsx
export function ShippingMethodSelector({ 
  region, 
  onSelect, 
  selected 
}: {
  region: Region;
  onSelect: (method: ShippingMethod) => void;
  selected?: ShippingMethod;
}) {
  const { data: methods } = useQuery({
    queryKey: ['/api/shipping-methods', { region }],
  });
  
  return (
    <div className="space-y-3">
      {methods?.map(method => (
        <Card 
          key={method.id}
          className={selected?.id === method.id ? 'border-primary' : ''}
          onClick={() => onSelect(method)}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-3">
              <Truck className="w-5 h-5" />
              <div>
                <p className="font-medium">{method.name}</p>
                <p className="text-sm text-muted-foreground">
                  {method.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  Entrega en {method.estimatedDays} días
                </p>
              </div>
            </div>
            <div className="text-right">
              {method.price > 0 ? (
                <p className="font-semibold">{formatPrice(method.price)}</p>
              ) : (
                <Badge variant="success">Gratis</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

```tsx
// client/src/components/cart/payment-method-selector.tsx
export function PaymentMethodSelector({ 
  region, 
  onSelect, 
  selected 
}: {
  region: Region;
  onSelect: (method: PaymentMethod) => void;
  selected?: PaymentMethod;
}) {
  const { data: methods } = useQuery({
    queryKey: ['/api/payment-methods', { region }],
  });
  
  return (
    <div className="space-y-3">
      {methods?.map(method => (
        <Card 
          key={method.id}
          className={selected?.id === method.id ? 'border-primary' : ''}
          onClick={() => onSelect(method)}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-3">
              {method.type === 'card' && <CreditCard className="w-5 h-5" />}
              {method.type === 'paypal' && <span>💳</span>}
              {method.type === 'cash' && <Banknote className="w-5 h-5" />}
              {method.type === 'transfer' && <Building className="w-5 h-5" />}
              <div>
                <p className="font-medium">{method.name}</p>
                <p className="text-sm text-muted-foreground">
                  {method.description}
                </p>
              </div>
            </div>
            <Check className={selected?.id === method.id ? '' : 'invisible'} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

### 5. Admin Panel (client/src/pages/admin.tsx)

**Nuevas pestañas:**
- **Métodos de Envío**
- **Métodos de Pago**

**Features:**
- CRUD de shipping methods
- CRUD de payment methods
- Toggle activo/inactivo
- Configuración de precios por región
- Configuración de API keys (Stripe, PayPal, Conekta)

```tsx
// Nueva pestaña en admin
<TabsContent value="shipping-methods">
  <Card>
    <CardHeader>
      <CardTitle>Métodos de Envío</CardTitle>
      <Button onClick={() => setIsCreateShippingDialogOpen(true)}>
        Agregar Método
      </Button>
    </CardHeader>
    <CardContent>
      {/* Tabla con métodos de envío */}
      {/* Botones editar/eliminar */}
    </CardContent>
  </Card>
</TabsContent>

<TabsContent value="payment-methods">
  <Card>
    <CardHeader>
      <CardTitle>Métodos de Pago</CardTitle>
      <Button onClick={() => setIsCreatePaymentDialogOpen(true)}>
        Agregar Método
      </Button>
    </CardHeader>
    <CardContent>
      {/* Tabla con métodos de pago */}
      {/* Configuración de API keys */}
    </CardContent>
  </Card>
</TabsContent>
```

### 6. Integración con Payment Providers

```typescript
// server/payment-providers/
// - stripe.ts (ya existe)
// - paypal.ts (nuevo)
// - conekta.ts (nuevo - para OXXO)
// - bank-transfer.ts (nuevo - instrucciones)

// Cada provider implementa interface:
interface PaymentProvider {
  createPayment(amount, currency, metadata): Promise<PaymentIntent>;
  confirmPayment(paymentId): Promise<PaymentResult>;
  refundPayment(paymentId): Promise<RefundResult>;
}
```

---

## 📝 Orden de Implementación Recomendado

1. ✅ **Base de datos** (COMPLETADO)
2. **Backend Storage Layer** - Funciones CRUD
3. **Backend API Routes** - Endpoints públicos y admin
4. **Frontend Components** - Selectores de envío/pago
5. **Cart Flow Update** - Agregar nuevos pasos
6. **Admin Panel** - CRUD UI
7. **Payment Providers** - Integración PayPal/OXXO
8. **Testing** - Probar flujo completo

---

## 🎯 Próximos Pasos Inmediatos

Para continuar, necesitas elegir:

**A) Implementación rápida básica** (2-3 horas):
- Backend endpoints básicos
- Frontend: selectores simples
- Solo Stripe (tarjeta)
- Admin: solo lectura

**B) Implementación completa** (1-2 días):
- Todo el CRUD backend
- Todos los payment providers
- Admin completo con config
- Testing exhaustivo

¿Qué prefieres implementar primero?
