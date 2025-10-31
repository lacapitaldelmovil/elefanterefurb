# 💳 Sistema de Financiación - Guía Completa

## ✅ Estado de Implementación

- ✅ Base de datos migrada
- ✅ Componente de financiación creado
- ✅ Integrado en configurador
- ✅ Panel de administración actualizado
- ✅ Cálculo automático de cuotas

---

## 📋 Configuración en Admin

### 1. Accede al Panel de Administración

```
URL: /admin
Pestaña: "Productos"
```

### 2. Crear/Editar Producto

Al crear o editar un producto, encontrarás la sección **"Opciones de Financiación"**:

```
┌─────────────────────────────────────────────┐
│ 💳 OPCIONES DE FINANCIACIÓN                │
├─────────────────────────────────────────────┤
│                                             │
│ ☑️ Habilitar Financiación                  │
│   Permitir compra a plazos para este       │
│   producto                                  │
│                                             │
│ ┌──────────┬──────────┬────────────┐       │
│ │ Plazos   │ TAE (%)  │ Importe    │       │
│ │ Defecto  │          │ Mínimo (€) │       │
│ ├──────────┼──────────┼────────────┤       │
│ │ [6 meses]│ [9.00]   │ [100.00]   │       │
│ └──────────┴──────────┴────────────┘       │
│                                             │
└─────────────────────────────────────────────┘
```

### 3. Campos Disponibles

| Campo | Descripción | Valor Por Defecto | Ejemplo |
|-------|-------------|-------------------|---------|
| **Habilitar Financiación** | Activa/desactiva financiación | ✅ Activado | Switch ON/OFF |
| **Plazos por Defecto** | Cuotas pre-seleccionadas | 6 meses | 3, 6, 12, 24 |
| **TAE (%)** | Tasa anual equivalente | 9.00% | 0.00 - 25.00 |
| **Importe Mínimo** | Precio mínimo para financiar | 100.00€ | 50.00 - 500.00 |

---

## 🎯 Comportamiento del Sistema

### Condiciones para Mostrar Financiación

```javascript
SI (financingEnabled === true) 
   Y (precioTotal >= minFinancingAmount)
ENTONCES
   → Mostrar calculador de financiación
SINO
   → NO mostrar
```

### Ejemplo Práctico

**Producto A: iPhone 15 Pro**
- Precio: 850€
- Financiación: ✅ Habilitada
- Importe mínimo: 100€
- **Resultado**: ✅ SE MUESTRA financiación

**Producto B: Funda iPhone**
- Precio: 25€
- Financiación: ✅ Habilitada
- Importe mínimo: 100€
- **Resultado**: ❌ NO SE MUESTRA (precio < mínimo)

**Producto C: iPhone SE**
- Precio: 350€
- Financiación: ❌ Deshabilitada
- **Resultado**: ❌ NO SE MUESTRA (deshabilitada)

---

## 💰 Cálculo de Cuotas

### Fórmula Utilizada

```
Cuota Mensual = (P × r × (1+r)^n) / ((1+r)^n - 1)

Donde:
  P = Principal (precio total)
  r = TAE / 100 / 12 (tasa mensual)
  n = número de meses
```

### Ejemplo de Cálculo

**Datos:**
- Precio: 250€
- TAE: 9%
- Plazo: 6 meses

**Cálculo:**
```
r = 9 / 100 / 12 = 0.0075
n = 6

Cuota = (250 × 0.0075 × (1.0075)^6) / ((1.0075)^6 - 1)
      = (250 × 0.0075 × 1.0459) / (0.0459)
      = 1.9610 / 0.0459
      = 42.72€/mes

Total = 42.72 × 6 = 256.32€
Intereses = 256.32 - 250 = 6.32€
```

---

## 🖥️ Vista en el Configurador

### Ubicación

El componente de financiación aparece automáticamente:

```
1. Seleccionar Modelo
2. Seleccionar Almacenamiento
3. Seleccionar Color
4. Seleccionar Condición
   ↓
┌─────────────────────────────────┐
│ VISTA PREVIA                    │
├─────────────────────────────────┤
│ Imagen del producto             │
│                                 │
│ Precio: 250 €                   │
│                                 │
│ ┌─────────────────────────────┐ │
│ │ 💳 Financiación Disponible  │ │
│ │                             │ │
│ │ desde 38 €/mes              │ │
│ │ en 6 cuotas • 9% TAE       │ │
│ │                             │ │
│ │ Selecciona el plazo:        │ │
│ │ [3x] [6x] [12x] [24x]      │ │
│ │ 76€  38€  21€   12€        │ │
│ │                             │ │
│ │ Precio base:    250.00 €    │ │
│ │ Intereses:       18.30 €    │ │
│ │ ─────────────────────────   │ │
│ │ Total a pagar:  268.30 €    │ │
│ └─────────────────────────────┘ │
│                                 │
│ [Añadir al Carrito]            │
└─────────────────────────────────┘
```

### Interactividad

1. **Selector de Plazos**: Clickea 3x, 6x, 12x o 24x
2. **Actualización Automática**: 
   - Cambia la cuota mensual
   - Recalcula intereses
   - Actualiza total a pagar
3. **Responsive**: Se adapta a móvil, tablet y desktop

---

## 📱 Responsive Design

### Mobile (< 640px)
```
┌──────────────────────┐
│ 💳 Financiación  ℹ️  │
├──────────────────────┤
│ desde 38 €/mes       │
│ en 6 cuotas • 9% TAE │
│                      │
│ Plazos:              │
│ ┌────┬────┬────┬────┐│
│ │ 3x │ 6x │12x │24x ││
│ │76€ │38€ │21€ │12€ ││
│ └────┴────┴────┴────┘│
└──────────────────────┘
```

### Tablet/Desktop (≥ 640px)
```
┌────────────────────────────────────┐
│ 💳 Financiación Disponible     ℹ️  │
├────────────────────────────────────┤
│ desde 38 €/mes                     │
│ en 6 cuotas • 9% TAE              │
│                                    │
│ Selecciona el plazo:               │
│ ┌────────┬────────┬────────┬────┐ │
│ │   3x   │   6x   │  12x   │24x │ │
│ │ 76.50€ │ 38.72€ │ 21.11€ │12€ │ │
│ └────────┴────────┴────────┴────┘ │
│                                    │
│ Precio base:        250.00 €       │
│ Intereses:           18.30 €       │
│ ───────────────────────────────    │
│ Total a pagar:      268.30 €       │
└────────────────────────────────────┘
```

---

## 🔧 Configuraciones Recomendadas

### Por Rango de Precio

| Precio Producto | Financiación | Plazos | TAE | Importe Mín |
|----------------|--------------|--------|-----|-------------|
| < 100€         | ❌ NO        | -      | -   | -           |
| 100€ - 300€    | ✅ SI        | 3-6    | 9%  | 100€        |
| 300€ - 600€    | ✅ SI        | 6-12   | 9%  | 100€        |
| > 600€         | ✅ SI        | 12-24  | 7%  | 100€        |

### Por Categoría

| Categoría | Financiación | Configuración |
|-----------|--------------|---------------|
| **Flagship** (iPhone 15 Pro) | ✅ SI | 12 meses, 7% TAE |
| **Premium** (iPhone 14 Pro) | ✅ SI | 6-12 meses, 9% TAE |
| **Mid-Range** (iPhone 13) | ✅ SI | 6 meses, 9% TAE |
| **Budget** (iPhone SE) | ✅ SI | 3-6 meses, 12% TAE |
| **Accesorios** | ❌ NO | - |

---

## 🎨 Personalización Avanzada

### Cambiar TAE por Categoría

En `/admin`, al crear producto:

1. Productos Premium (> 800€):
   - TAE: `7.00%` (más competitivo)
   
2. Productos Mid-Range (400-800€):
   - TAE: `9.00%` (estándar)
   
3. Productos Entry (< 400€):
   - TAE: `12.00%` (mayor interés)

### Sin Intereses (Promoción)

Para ofrecer "0% TAE":
- TAE: `0.00%`
- El cálculo mostrará: `Intereses: 0.00€`
- Total = Precio base

---

## 📊 Análisis de Rentabilidad

### Ejemplo Real

**Producto: iPhone 14 Pro 256GB**
- Precio: 850€
- Configuración: 12 meses, 9% TAE

**Resultados:**
```
Cuota mensual: 74.58€
Total pagado:  894.96€
Beneficio financiero: 44.96€ (5.29%)
```

**ROI:**
- Margen producto: 20% = 170€
- Margen financiero: 5.29% = 44.96€
- **Total margen: 214.96€ (25.29%)**

---

## ⚠️ Consideraciones Legales

### Información Obligatoria (España)

Al mostrar financiación, debes incluir:
- ✅ TAE (Tasa Anual Equivalente)
- ✅ TIN (Tipo de Interés Nominal) - si aplica
- ✅ Importe total a pagar
- ✅ Número de cuotas
- ✅ Importe de cada cuota

**Nota**: El componente ya incluye toda esta información.

### Texto Legal Recomendado

```
"Financiación sujeta a aprobación. 
TAE: X.XX%. Sin comisiones de apertura.
Ejemplo representativo para un importe de XXX€..."
```

---

## 🚀 Casos de Uso

### Caso 1: Cliente compra iPhone 15 Pro (899€)

1. Entra al configurador
2. Selecciona: 256GB, Azul Titanio, Grado A
3. **Ve automáticamente**: "desde 75€/mes en 12 cuotas"
4. Puede cambiar a 24 meses: "desde 41€/mes"
5. Añade al carrito con financiación seleccionada

### Caso 2: Cliente con presupuesto limitado

1. Producto caro (850€)
2. Ve: "desde 36€/mes en 24 cuotas"
3. **Convierte la venta** que de otra forma no haría
4. Incrementa ticket promedio

### Caso 3: Promoción Sin Intereses

1. Admin configura: TAE = 0%
2. Cliente ve: "0€ de intereses"
3. Paga exactamente el precio base
4. Mayor conversión en promociones

---

## 📈 Métricas a Monitorear

### KPIs Recomendados

1. **Tasa de Conversión con Financiación**
   - % de compras que usan financiación
   
2. **Ticket Promedio**
   - Comparar con/sin financiación
   
3. **Plazo Más Popular**
   - ¿Prefieren 6, 12 o 24 meses?
   
4. **Revenue Adicional**
   - Ingresos por intereses de financiación

---

## 🔄 Actualizaciones Futuras

### Próximas Mejoras Sugeridas

- [ ] Integración con pasarelas de pago (Klarna, Aplazame)
- [ ] Cálculo de comisiones bancarias
- [ ] Historial de planes de financiación por cliente
- [ ] Dashboard de financiación en admin
- [ ] Exportar solicitudes de financiación
- [ ] Notificaciones de pago de cuotas

---

## 📞 Soporte

Si necesitas ajustar algo:
- Cambiar TAE por defecto
- Agregar más plazos (ej: 18, 36 meses)
- Modificar diseño del componente
- Integrar con proveedor de financiación

¡Todo está listo para usar! 🎉
