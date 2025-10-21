# Sistema Trade-In Mejorado - Arquitectura Completa

## Estado Actual: 20 de Octubre, 2025

### ✅ COMPLETADO

#### 1. Base de Datos
- ✅ Tabla `trade_in_pricing_config` creada con 27 modelos
- ✅ Precios base EUR/MXN
- ✅ Multiplicadores por condición (Excelente/Bueno/Aceptable)
- ✅ Multiplicadores por almacenamiento (64GB - 1TB)
- ✅ 15 tipos de penalizaciones configurables
- ✅ 4 tipos de bonificaciones por accesorios
- ✅ Schema TypeScript actualizado

#### 2. Formulario (Parcial)
- ✅ Paso 1: Información básica (Modelo, Storage, Color, Año)
- ✅ Paso 2: Condición física (Estado general, Pantalla, Cuerpo)
- ⏳ Falta: Pasos 3, 4, 5 y página de resultado

---

## 🎯 PENDIENTE DE IMPLEMENTAR

### A. Completar Formulario Enhanced

#### Paso 3: Funcionalidad Técnica
```tsx
- Batería (Excelente 100-80%, Bueno 80-60%, Regular 60-40%, Pobre <40%)
- Cámaras (Todas funcionan / Alguna con problemas / No funcionan)
- Botones (Todos / Algunos / No funcionan)
- Altavoces (Perfecto / Bajo volumen / No funciona)
- Micrófono (Perfecto / Con ruido / No funciona)
- Face ID/Touch ID (Funciona / No funciona / No aplica)
- Puerto de carga (Perfecto / Funciona con dificultad / No funciona)
- WiFi (Perfecto / Intermitente / No funciona)
- Bluetooth (Perfecto / Intermitente / No funciona)
- Vibración (Funciona / No funciona)
```

#### Paso 4: Historial y Accesorios
```tsx
- ¿Ha sido reparado? (checkbox + textarea de detalles)
- ¿Tiene daño por agua? (checkbox)
- ¿iCloud está eliminado? (checkbox - CRÍTICO)
- Accesorios incluidos:
  * Caja original (checkbox + bonus €20)
  * Cargador (checkbox + bonus €15)
  * Cable (checkbox + bonus €10)
  * Auriculares (checkbox + bonus €25)
```

#### Paso 5: Información Adicional
```tsx
- IMEI (opcional, input text, validación 15 dígitos)
- Notas adicionales (textarea opcional)
- Confirmación de términos (checkbox obligatorio)
```

#### Paso 6: Resultado (Nueva página)
```tsx
<Card className="resultado-valoracion">
  <AnimatedPrice value={estimatedValue} />
  <BreakdownDetails>
    - Precio base del modelo
    - Ajuste por almacenamiento
    - Ajuste por condición
    - Penalizaciones aplicadas
    - Bonificaciones aplicadas
    - TOTAL ESTIMADO
  </BreakdownDetails>
  <Buttons>
    - "Aceptar Oferta" (crea trade-in, redirect a dashboard)
    - "Modificar Respuestas" (vuelve al paso 1)
    - "Cancelar"
  </Buttons>
</Card>
```

---

### B. Backend: Storage Methods

#### Archivo: `server/storage.ts`

```typescript
// Añadir a IStorage interface:
interface IStorage {
  // ... existing methods
  getPricingConfig(deviceModel: string): Promise<TradeInPricingConfig | null>;
  getAllPricingConfigs(): Promise<TradeInPricingConfig[]>;
  updatePricingConfig(id: string, data: Partial<TradeInPricingConfig>): Promise<TradeInPricingConfig>;
}

// Implementación en PostgresStorage:
async getPricingConfig(deviceModel: string): Promise<TradeInPricingConfig | null> {
  const results = await this.db
    .select()
    .from(tradeInPricingConfig)
    .where(eq(tradeInPricingConfig.deviceModel, deviceModel))
    .limit(1);
  return results[0] || null;
}

async getAllPricingConfigs(): Promise<TradeInPricingConfig[]> {
  return this.db
    .select()
    .from(tradeInPricingConfig)
    .where(eq(tradeInPricingConfig.isActive, true))
    .orderBy(tradeInPricingConfig.displayName);
}

async updatePricingConfig(id: string, data: Partial<TradeInPricingConfig>): Promise<TradeInPricingConfig> {
  const updated = await this.db
    .update(tradeInPricingConfig)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(tradeInPricingConfig.id, id))
    .returning();
  return updated[0];
}
```

---

### C. Backend: Actualizar Endpoint de Cálculo

#### Archivo: `server/routes.ts`

```typescript
app.post("/api/trade-ins/calculate", async (req, res) => {
  try {
    const { 
      deviceModel, 
      deviceStorage, 
      deviceCondition,
      batteryHealth,
      screenCondition,
      bodyCondition,
      camerasWorking,
      buttonsWorking,
      speakersWorking,
      microphoneWorking,
      faceIdTouchIdWorking,
      chargingPortWorking,
      wifiWorking,
      bluetoothWorking,
      hasOriginalBox,
      hasCharger,
      hasCable,
      hasEarphones,
    } = req.body;

    // 1. Obtener configuración de precios del modelo
    const pricingConfig = await storage.getPricingConfig(deviceModel);
    
    if (!pricingConfig) {
      return res.status(404).json({ message: "Modelo no encontrado en configuración" });
    }

    // 2. Calcular precio base
    let basePrice = parseFloat(pricingConfig.basePriceEur || '0');

    // 3. Aplicar multiplicador por almacenamiento
    const storageMultipliers: Record<string, string> = {
      '64GB': pricingConfig.storage64gbMultiplier,
      '128GB': pricingConfig.storage128gbMultiplier,
      '256GB': pricingConfig.storage256gbMultiplier,
      '512GB': pricingConfig.storage512gbMultiplier,
      '1TB': pricingConfig.storage1tbMultiplier,
    };
    const storageMultiplier = parseFloat(storageMultipliers[deviceStorage] || '1.00');
    basePrice *= storageMultiplier;

    // 4. Aplicar multiplicador por condición
    const conditionMultipliers: Record<string, string> = {
      'Excelente': pricingConfig.conditionExcellentMultiplier,
      'Bueno': pricingConfig.conditionGoodMultiplier,
      'Aceptable': pricingConfig.conditionAcceptableMultiplier,
    };
    const conditionMultiplier = parseFloat(conditionMultipliers[deviceCondition] || '1.00');
    basePrice *= conditionMultiplier;

    // 5. Aplicar penalizaciones
    let totalPenalties = 0;

    // Batería
    if (batteryHealth === 'Regular') {
      totalPenalties += parseFloat(pricingConfig.batteryFairPenalty || '0');
    } else if (batteryHealth === 'Pobre') {
      totalPenalties += parseFloat(pricingConfig.batteryPoorPenalty || '0');
    } else if (batteryHealth === 'Bueno') {
      totalPenalties += parseFloat(pricingConfig.batteryGoodPenalty || '0');
    }

    // Pantalla
    if (screenCondition === 'Rayones Visibles') {
      totalPenalties += parseFloat(pricingConfig.screenScratchedPenalty || '0');
    } else if (screenCondition === 'Grietas') {
      totalPenalties += parseFloat(pricingConfig.screenCrackedPenalty || '0');
    }

    // Cuerpo
    if (bodyCondition === 'Rayones Notorios') {
      totalPenalties += parseFloat(pricingConfig.bodyScratchedPenalty || '0');
    } else if (bodyCondition === 'Abolladuras') {
      totalPenalties += parseFloat(pricingConfig.bodyDentedPenalty || '0');
    }

    // Funcionalidad
    if (camerasWorking !== 'Todas funcionan') {
      totalPenalties += parseFloat(pricingConfig.cameraDefectPenalty || '0');
    }
    if (buttonsWorking !== 'Todos') {
      totalPenalties += parseFloat(pricingConfig.buttonDefectPenalty || '0');
    }
    if (speakersWorking !== 'Perfecto') {
      totalPenalties += parseFloat(pricingConfig.speakerDefectPenalty || '0');
    }
    if (microphoneWorking !== 'Perfecto') {
      totalPenalties += parseFloat(pricingConfig.microphoneDefectPenalty || '0');
    }
    if (faceIdTouchIdWorking === 'No funciona') {
      totalPenalties += parseFloat(pricingConfig.faceidDefectPenalty || '0');
    }
    if (chargingPortWorking !== 'Perfecto') {
      totalPenalties += parseFloat(pricingConfig.chargingPortDefectPenalty || '0');
    }
    if (wifiWorking !== 'Perfecto') {
      totalPenalties += parseFloat(pricingConfig.wifiDefectPenalty || '0');
    }
    if (bluetoothWorking !== 'Perfecto') {
      totalPenalties += parseFloat(pricingConfig.bluetoothDefectPenalty || '0');
    }

    // 6. Aplicar bonificaciones por accesorios
    let totalBonuses = 0;
    if (hasOriginalBox) {
      totalBonuses += parseFloat(pricingConfig.hasBoxBonus || '0');
    }
    if (hasCharger) {
      totalBonuses += parseFloat(pricingConfig.hasChargerBonus || '0');
    }
    if (hasCable) {
      totalBonuses += parseFloat(pricingConfig.hasCableBonus || '0');
    }
    if (hasEarphones) {
      totalBonuses += parseFloat(pricingConfig.hasEarphonesBonus || '0');
    }

    // 7. Calcular valor final
    const estimatedValue = Math.max(0, basePrice - totalPenalties + totalBonuses);

    // 8. Retornar con desglose
    res.json({
      estimatedValue: Math.round(estimatedValue * 100) / 100,
      breakdown: {
        basePrice: Math.round(parseFloat(pricingConfig.basePriceEur) * 100) / 100,
        storageAdjustment: Math.round((basePrice / conditionMultiplier - parseFloat(pricingConfig.basePriceEur)) * 100) / 100,
        conditionAdjustment: Math.round((basePrice - basePrice / conditionMultiplier) * 100) / 100,
        penalties: Math.round(totalPenalties * 100) / 100,
        bonuses: Math.round(totalBonuses * 100) / 100,
      }
    });

  } catch (error: any) {
    console.error("Error calculating trade-in value:", error);
    res.status(500).json({ message: "Error al calcular el valor" });
  }
});
```

---

### D. Panel Admin: Configuración de Precios

#### Archivo: `client/src/pages/admin.tsx`

```tsx
// Añadir nuevo tab "Configuración Trade-In"

<Tabs.Content value="tradein-config">
  <Card>
    <CardHeader>
      <CardTitle>Configuración de Precios Trade-In</CardTitle>
      <CardDescription>
        Gestiona los precios base y ajustes para cada modelo de iPhone
      </CardDescription>
    </CardHeader>
    <CardContent>
      <TradeInPricingConfigTable />
    </CardContent>
  </Card>
</Tabs.Content>
```

#### Componente: `TradeInPricingConfigTable`

```tsx
// Tabla con DataTable de shadcn
// Columnas: Modelo, Precio Base EUR, Precio Base MXN, Multiplicadores, Acciones
// Row expandible para ver/editar penalizaciones y bonificaciones
// Edición inline con debounce para auto-guardar
// Botón "Guardar cambios" con confirmación
```

---

## 📊 Flujo Completo del Usuario

```
1. Usuario → /trade-in
2. Enhanced Form Paso 1 (Modelo, Storage, Color)
3. Enhanced Form Paso 2 (Condición física)
4. Enhanced Form Paso 3 (Funcionalidad técnica - 10 pruebas)
5. Enhanced Form Paso 4 (Historial y accesorios)
6. Enhanced Form Paso 5 (IMEI y notas)
7. Click "Calcular Valor"
   → Backend consulta pricing_config
   → Aplica multiplicadores y penalizaciones
   → Retorna valor + breakdown
8. Página de Resultado (Paso 6)
   → Muestra valor estimado con animación
   → Desglose detallado
   → Botón "Aceptar Oferta"
9. Click "Aceptar Oferta"
   → Crea trade-in en DB
   → Redirect a /dashboard
10. Admin → Panel Admin → Trade-Ins
    → Revisa solicitud
    → Aprueba con valor final
11. Usuario ve trade-in aprobado en dashboard
12. Usuario añade productos al carrito
13. En carrito → Selector de trade-in
14. Descuento aplicado automáticamente
15. Checkout completo → Orden con trade_in_id
```

---

## 🎨 Mejoras de UX

- ✨ Animaciones fluidas en cada transición
- 📊 Progress bar con porcentaje
- ✅ Validación en tiempo real
- 💡 Tooltips explicativos
- 🎯 Feedback visual inmediato
- 📱 Diseño responsive perfecto
- ⚡ Loading states en todas las acciones
- 🎉 Confetti animation al aceptar oferta

---

## 📝 Próximos Pasos

1. ✅ Completar pasos 3, 4, 5 del formulario
2. ✅ Crear página de resultado (Paso 6)
3. ✅ Implementar storage methods
4. ✅ Actualizar endpoint /api/trade-ins/calculate
5. ✅ Crear endpoints admin para pricing config
6. ✅ Crear componente TradeInPricingConfigTable
7. ✅ Integrar en panel admin
8. ✅ Testing completo E2E

---

**Estado:** 40% Completado
**Tiempo Estimado Restante:** 2-3 horas
**Prioridad:** 🔥 ALTA
