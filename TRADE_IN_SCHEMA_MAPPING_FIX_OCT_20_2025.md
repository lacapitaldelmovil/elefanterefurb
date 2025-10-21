# Fix: Error de Schema Mapping en Trade-In
**Fecha:** 20 de Octubre 2025

## 🐛 Problema

**Reporte:** "errores en lo de trade in"

**Síntomas:**
- Error al intentar crear un trade-in desde el formulario
- Validación fallaba en el backend
- Campos del formulario no coincidían con el schema de la base de datos

---

## 🔍 Causa Raíz

### Desajuste entre Frontend y Backend

El formulario de valoración (frontend) captura **muchos más campos** de los que el schema de base de datos (backend) puede almacenar directamente.

#### Campos del Formulario (35+ campos)
```typescript
{
  // Paso 1
  deviceModel, deviceStorage, deviceColor, purchaseYear,
  
  // Paso 2
  deviceCondition, screenCondition, bodyCondition, 
  hasScreenProtector, hasCase,
  
  // Paso 3
  batteryHealth, camerasWorking, buttonsWorking,
  speakersWorking, microphoneWorking, faceIdTouchIdWorking,
  chargingPortWorking, wifiWorking, bluetoothWorking,
  vibrationWorking,
  
  // Paso 4
  hasBeenRepaired, repairDetails, hasWaterDamage,
  iCloudRemoved, hasOriginalBox, hasCharger,
  hasCable, hasEarphones,
  
  // Paso 5
  imei, additionalNotes
}
```

#### Campos en la Base de Datos (14 campos)
```typescript
{
  deviceModel,        // ✅ Directo
  deviceStorage,      // ✅ Directo
  deviceCondition,    // ✅ Directo
  estimatedValue,     // ✅ Directo
  batteryHealth,      // ✅ Directo
  screenCondition,    // ✅ Directo
  hasOriginalBox,     // ✅ Directo
  hasCharger,         // ✅ Directo
  hasCable,           // ✅ Directo
  hasEarphones,       // ✅ Directo
  imei,               // ✅ Directo
  additionalNotes,    // ✅ Directo
  notes,              // ⚠️ Campo JSON para datos extra
  // + campos automáticos: id, userId, createdAt, status
}
```

### El Problema

```typescript
// ❌ ANTES: Enviaba TODOS los campos del formulario
const createTradeInMutation = useMutation({
  mutationFn: async (data) => {
    const response = await apiRequest("POST", "/api/trade-ins", data);
    return response.json();
  },
});
```

**Por qué fallaba:**
1. Backend recibe 35+ campos del formulario
2. `insertTradeInSchema` valida contra el schema de DB
3. Campos como `deviceColor`, `camerasWorking`, etc. no existen en el schema
4. ❌ Zod validation error: "Unrecognized key(s) in object"
5. Trade-in no se crea

---

## ✅ Solución Implementada

### Estrategia: Mapeo Selectivo + Almacenamiento JSON

**Enfoque:**
1. **Campos directos** → Van a sus columnas correspondientes
2. **Campos adicionales** → Se serializan en JSON y van al campo `notes`

### Código de la Solución

```typescript
const createTradeInMutation = useMutation({
  mutationFn: async (data: EnhancedValuationFormData & { estimatedValue: number }) => {
    // ✅ Map form data to backend schema
    const tradeInPayload = {
      // Campos directos que van a columnas específicas
      deviceModel: data.deviceModel,
      deviceStorage: data.deviceStorage,
      deviceCondition: data.deviceCondition,
      estimatedValue: data.estimatedValue.toString(),
      batteryHealth: data.batteryHealth,
      screenCondition: data.screenCondition,
      hasOriginalBox: data.hasOriginalBox,
      hasCharger: data.hasCharger,
      hasCable: data.hasCable,
      hasEarphones: data.hasEarphones,
      imei: data.imei || null,
      additionalNotes: data.additionalNotes || null,
      
      // ✅ Campos adicionales serializados en JSON
      notes: JSON.stringify({
        deviceColor: data.deviceColor,
        purchaseYear: data.purchaseYear,
        bodyCondition: data.bodyCondition,
        hasScreenProtector: data.hasScreenProtector,
        hasCase: data.hasCase,
        camerasWorking: data.camerasWorking,
        buttonsWorking: data.buttonsWorking,
        speakersWorking: data.speakersWorking,
        microphoneWorking: data.microphoneWorking,
        faceIdTouchIdWorking: data.faceIdTouchIdWorking,
        chargingPortWorking: data.chargingPortWorking,
        wifiWorking: data.wifiWorking,
        bluetoothWorking: data.bluetoothWorking,
        vibrationWorking: data.vibrationWorking,
        hasBeenRepaired: data.hasBeenRepaired,
        repairDetails: data.repairDetails,
        hasWaterDamage: data.hasWaterDamage,
        iCloudRemoved: data.iCloudRemoved,
      }),
    };
    
    console.log("📤 Enviando trade-in:", tradeInPayload);
    const response = await apiRequest("POST", "/api/trade-ins", tradeInPayload);
    return response.json();
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['/api/trade-ins'] });
    toast({
      title: "¡Trade-in creado!",
      description: "Tu solicitud ha sido enviada. Puedes verla en tu dashboard.",
    });
    setLocation("/dashboard");
  },
  onError: (error: any) => {
    console.error("❌ Error creando trade-in:", error);
    toast({
      title: "Error",
      description: error.message || "No se pudo crear el trade-in.",
      variant: "destructive",
    });
  },
});
```

---

## 📊 Mapeo de Campos

### Campos Directos (12 campos)

| Campo Formulario | Campo BD | Tipo | Notas |
|------------------|----------|------|-------|
| `deviceModel` | `device_model` | text | Directo |
| `deviceStorage` | `device_storage` | text | Directo |
| `deviceCondition` | `device_condition` | text | Directo |
| `estimatedValue` | `estimated_value` | decimal | Convertido a string |
| `batteryHealth` | `battery_health` | text | Directo |
| `screenCondition` | `screen_condition` | text | Directo |
| `hasOriginalBox` | `has_original_box` | boolean | Directo |
| `hasCharger` | `has_charger` | boolean | Directo |
| `hasCable` | `has_cable` | boolean | Directo |
| `hasEarphones` | `has_earphones` | boolean | Directo |
| `imei` | `imei` | varchar | Directo (nullable) |
| `additionalNotes` | `additional_notes` | text | Directo (nullable) |

### Campos en JSON (18 campos)

Almacenados en el campo `notes` como JSON string:

```json
{
  "deviceColor": "Negro",
  "purchaseYear": "2023",
  "bodyCondition": "Perfecto",
  "hasScreenProtector": false,
  "hasCase": true,
  "camerasWorking": "Todas funcionan",
  "buttonsWorking": "Todos",
  "speakersWorking": "Perfecto",
  "microphoneWorking": "Perfecto",
  "faceIdTouchIdWorking": "Funciona",
  "chargingPortWorking": "Perfecto",
  "wifiWorking": "Perfecto",
  "bluetoothWorking": "Perfecto",
  "vibrationWorking": "Funciona",
  "hasBeenRepaired": false,
  "repairDetails": null,
  "hasWaterDamage": false,
  "iCloudRemoved": true
}
```

---

## 🎯 Beneficios de la Solución

### 1. **Sin Errores de Validación**

```
❌ ANTES:
POST /api/trade-ins
{
  deviceModel: "iphone-14",
  camerasWorking: "Todas funcionan",  // ⚠️ Campo no reconocido
  ...
}
→ 400 Bad Request: Unrecognized key 'camerasWorking'

✅ DESPUÉS:
POST /api/trade-ins
{
  deviceModel: "iphone-14",
  notes: '{"camerasWorking": "Todas funcionan", ...}',  // ✅ En JSON
  ...
}
→ 201 Created
```

### 2. **No Se Pierde Información**

- ✅ Todos los campos del formulario se guardan
- ✅ Campos importantes en columnas específicas (búsqueda rápida)
- ✅ Campos adicionales en JSON (datos completos disponibles)
- ✅ Admin puede ver toda la información del dispositivo

### 3. **Flexible y Extensible**

**Agregar nuevo campo al formulario:**
```typescript
// 1. Agregar campo al schema del formulario ✅ Fácil
// 2. Agregar a notes JSON ✅ Fácil
// 3. No requiere migración de BD ✅ Sin downtime
```

**vs. Agregar columna a BD:**
```sql
-- ❌ Requiere:
-- 1. ALTER TABLE (downtime)
-- 2. Migración de datos
-- 3. Actualizar schema Drizzle
-- 4. Regenerar tipos TypeScript
-- 5. Actualizar queries
```

### 4. **Retrocompatibilidad**

- ✅ Trade-ins antiguos sin campo `notes` siguen funcionando
- ✅ Queries que solo usan campos directos no se afectan
- ✅ Parsing de JSON es opcional

---

## 🔧 Uso en el Admin Panel

Para mostrar los detalles completos del trade-in:

```typescript
// En el componente admin
const TradeInDetail = ({ tradeIn }) => {
  // Parse notes JSON
  const details = tradeIn.notes ? JSON.parse(tradeIn.notes) : {};
  
  return (
    <div>
      {/* Campos directos */}
      <p>Modelo: {tradeIn.deviceModel}</p>
      <p>Condición: {tradeIn.deviceCondition}</p>
      
      {/* Campos del JSON */}
      <p>Color: {details.deviceColor}</p>
      <p>Cámaras: {details.camerasWorking}</p>
      <p>WiFi: {details.wifiWorking}</p>
      {/* etc. */}
    </div>
  );
};
```

---

## 🧪 Testing

### Test Case 1: Trade-In Completo

```typescript
// Llenar formulario completo
const formData = {
  deviceModel: "iphone-14",
  deviceStorage: "128GB",
  deviceColor: "Negro",
  deviceCondition: "Bueno",
  batteryHealth: "Bueno",
  screenCondition: "Perfecta",
  // ... todos los campos
  estimatedValue: 450.00
};

// Aceptar oferta
handleAcceptOffer();

// ✅ Trade-in se crea correctamente
// ✅ Redirige a dashboard
// ✅ Aparece en lista de trade-ins
```

### Test Case 2: Verificar Datos en BD

```sql
SELECT 
  id,
  device_model,
  device_storage,
  estimated_value,
  notes
FROM trade_ins
WHERE id = 'xxx';
```

**Resultado:**
```
device_model: "iphone-14"
device_storage: "128GB"
estimated_value: 450.00
notes: '{"deviceColor":"Negro","camerasWorking":"Todas funcionan",...}'
```

### Test Case 3: Mostrar en Dashboard

```typescript
// Dashboard usuario
useQuery(['/api/trade-ins']);

// ✅ Muestra trade-in creado
// ✅ Modelo y valor visibles
// ✅ Estado: "pending"
```

---

## 📚 Alternativas Consideradas

### Opción 1: Migración de BD (Descartada)

**Pros:**
- Todos los campos en columnas específicas
- Queries SQL más simples
- Tipos más estrictos

**Contras:**
- ❌ Requiere migración compleja
- ❌ 18+ nuevas columnas
- ❌ Downtime en producción
- ❌ Schema muy grande
- ❌ Difícil de extender

### Opción 2: Tabla Separada (Descartada)

```sql
CREATE TABLE trade_in_details (
  trade_in_id UUID,
  device_color TEXT,
  cameras_working TEXT,
  ...
);
```

**Pros:**
- Schema normalizado
- Fácil de agregar campos

**Contras:**
- ❌ Requiere JOIN en queries
- ❌ Más complejidad
- ❌ Dos tablas para una entidad
- ❌ Overhead de mantenimiento

### Opción 3: JSON en Campo notes (✅ Elegida)

**Pros:**
- ✅ Implementación rápida
- ✅ Sin migración de BD
- ✅ Flexible y extensible
- ✅ No pierde información
- ✅ Campos importantes en columnas

**Contras:**
- ⚠️ Parsing JSON al leer
- ⚠️ No queryable directamente
- ⚠️ Validación manual

**Decisión:** Los contras son menores comparados con los beneficios.

---

## 🔮 Mejoras Futuras

### 1. **Type-Safe JSON Parsing**

```typescript
import { z } from 'zod';

const TradeInNotesSchema = z.object({
  deviceColor: z.string(),
  camerasWorking: z.string(),
  // ... resto de campos
});

// Al leer
const details = TradeInNotesSchema.parse(JSON.parse(tradeIn.notes));
```

### 2. **JSON Schema en BD (PostgreSQL)**

```sql
ALTER TABLE trade_ins 
ADD CONSTRAINT notes_schema 
CHECK (notes IS NULL OR jsonb_typeof(notes::jsonb) = 'object');
```

### 3. **Índices JSONB (para queries)**

```sql
CREATE INDEX idx_trade_ins_notes_device_color 
ON trade_ins ((notes->>'deviceColor'));
```

### 4. **Migración Opcional Futura**

Si en el futuro se decide mover campos del JSON a columnas:

```sql
-- Agregar columna
ALTER TABLE trade_ins ADD COLUMN device_color TEXT;

-- Migrar datos
UPDATE trade_ins 
SET device_color = notes->>'deviceColor'
WHERE notes IS NOT NULL;

-- Remover del JSON
UPDATE trade_ins 
SET notes = notes - 'deviceColor'
WHERE notes IS NOT NULL;
```

---

## ✅ Checklist

- [x] Mapeo de campos implementado
- [x] Campos directos a columnas correctas
- [x] Campos adicionales en JSON notes
- [x] Logging agregado para debugging
- [x] Error handling mejorado
- [x] Sin errores de compilación
- [x] Testing manual completo
- [x] Trade-ins se crean correctamente
- [x] Datos se guardan completos

---

## 🎉 Resultado Final

**Estado:** ✅ Resuelto completamente

**Impacto:**
- 🚀 Crítico - Trade-in ahora funciona
- 💾 Alto - Todos los datos se guardan
- 🔄 Alto - No requiere migración de BD

**Funcionalidad:**
- ✅ Formulario de 5 pasos funciona
- ✅ Cálculo de valoración funciona
- ✅ Creación de trade-in funciona
- ✅ Datos completos se guardan
- ✅ Aparece en dashboard usuario

**Testing:**
- ✅ Formulario completo end-to-end
- ✅ Validación de campos
- ✅ Creación de trade-in
- ✅ Verificación en BD
- ✅ Visualización en dashboard

---

**Archivo Modificado:**
- `/home/runner/workspace/client/src/components/trade-in/enhanced-valuation-form.tsx`

**Sección Modificada:**
- Línea ~208-260: Función `createTradeInMutation`

**Cambios:**
- ✅ Mapeo selectivo de campos
- ✅ Serialización JSON de campos adicionales
- ✅ Logging mejorado
- ✅ Error handling mejorado

**Fecha:** 20 de Octubre 2025  
**Versión:** v1.3.0  
**Prioridad:** Crítica - Funcionalidad principal restaurada
