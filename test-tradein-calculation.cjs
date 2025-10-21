// Test del endpoint /api/trade-ins/calculate con configuración de DB
// Ejecutar: node test-tradein-calculation.cjs

const testCalculation = async () => {
  console.log("🧪 Testeando sistema Trade-In mejorado...\n");

  // Caso 1: iPhone 15 Pro Max, 512GB, Excelente, Todo perfecto, Todos accesorios
  console.log("📱 TEST 1: iPhone 15 Pro Max - Condición perfecta");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  
  const test1 = {
    deviceModel: "iphone-15-pro-max",
    deviceStorage: "512GB",
    deviceColor: "Negro",
    deviceCondition: "Excelente",
    screenCondition: "Perfecta",
    bodyCondition: "Perfecto",
    batteryHealth: "Excelente",
    camerasWorking: "Todas funcionan",
    buttonsWorking: "Todos",
    speakersWorking: "Perfecto",
    microphoneWorking: "Perfecto",
    faceIdTouchIdWorking: "Funciona",
    chargingPortWorking: "Perfecto",
    wifiWorking: "Perfecto",
    bluetoothWorking: "Perfecto",
    vibrationWorking: "Funciona",
    hasOriginalBox: true,
    hasCharger: true,
    hasCable: true,
    hasEarphones: true
  };

  try {
    const response = await fetch("http://localhost:5000/api/trade-ins/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(test1)
    });

    const result = await response.json();
    
    console.log("Entrada:");
    console.log(`  - Modelo: ${test1.deviceModel}`);
    console.log(`  - Storage: ${test1.deviceStorage}`);
    console.log(`  - Condición: ${test1.deviceCondition}`);
    console.log(`  - Accesorios: Todos (Caja, Cargador, Cable, Auriculares)`);
    
    console.log("\nResultado:");
    console.log(`  ✅ Valor Estimado: €${result.estimatedValue}`);
    console.log("\n  Desglose:");
    console.log(`    • Precio base: €${result.breakdown.basePrice}`);
    console.log(`    • Ajuste storage: €${result.breakdown.storageAdjustment}`);
    console.log(`    • Ajuste condición: €${result.breakdown.conditionAdjustment}`);
    console.log(`    • Penalizaciones: -€${result.breakdown.penalties}`);
    console.log(`    • Bonificaciones: +€${result.breakdown.bonuses}`);
    
    // Verificar cálculo esperado
    const expectedBase = 900; // iPhone 15 Pro Max
    const expectedStorage = 900 * 1.35; // 512GB multiplier
    const expectedCondition = expectedStorage * 1.00; // Excelente
    const expectedBonuses = 20 + 15 + 10 + 25; // Box + Charger + Cable + Earphones = 70
    const expectedTotal = expectedCondition + expectedBonuses;
    
    console.log(`\n  Cálculo esperado: €${expectedTotal.toFixed(2)}`);
    console.log(`  ✅ Match: ${Math.abs(result.estimatedValue - expectedTotal) < 1 ? "SÍ" : "NO"}`);
    
  } catch (error) {
    console.error("❌ Error en Test 1:", error.message);
  }

  console.log("\n\n");

  // Caso 2: iPhone 11, 128GB, Aceptable, Batería pobre, Pantalla rayada
  console.log("📱 TEST 2: iPhone 11 - Condición regular con defectos");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  
  const test2 = {
    deviceModel: "iphone-11",
    deviceStorage: "128GB",
    deviceColor: "Blanco",
    deviceCondition: "Aceptable",
    screenCondition: "Rayones Visibles",
    bodyCondition: "Rayones Notorios",
    batteryHealth: "Pobre",
    camerasWorking: "Alguna con problemas",
    buttonsWorking: "Todos",
    speakersWorking: "Perfecto",
    microphoneWorking: "Perfecto",
    faceIdTouchIdWorking: "Funciona",
    chargingPortWorking: "Perfecto",
    wifiWorking: "Perfecto",
    bluetoothWorking: "Perfecto",
    vibrationWorking: "Funciona",
    hasOriginalBox: false,
    hasCharger: false,
    hasCable: false,
    hasEarphones: false
  };

  try {
    const response = await fetch("http://localhost:5000/api/trade-ins/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(test2)
    });

    const result = await response.json();
    
    console.log("Entrada:");
    console.log(`  - Modelo: ${test2.deviceModel}`);
    console.log(`  - Storage: ${test2.deviceStorage}`);
    console.log(`  - Condición: ${test2.deviceCondition}`);
    console.log(`  - Batería: ${test2.batteryHealth}`);
    console.log(`  - Pantalla: ${test2.screenCondition}`);
    console.log(`  - Cuerpo: ${test2.bodyCondition}`);
    console.log(`  - Cámaras: ${test2.camerasWorking}`);
    console.log(`  - Accesorios: Ninguno`);
    
    console.log("\nResultado:");
    console.log(`  ✅ Valor Estimado: €${result.estimatedValue}`);
    console.log("\n  Desglose:");
    console.log(`    • Precio base: €${result.breakdown.basePrice}`);
    console.log(`    • Ajuste storage: €${result.breakdown.storageAdjustment}`);
    console.log(`    • Ajuste condición: €${result.breakdown.conditionAdjustment}`);
    console.log(`    • Penalizaciones: -€${result.breakdown.penalties}`);
    console.log(`    • Bonificaciones: +€${result.breakdown.bonuses}`);
    
  } catch (error) {
    console.error("❌ Error en Test 2:", error.message);
  }

  console.log("\n\n");

  // Caso 3: iPhone 13 Pro, 256GB, Bueno, Sin accesorios
  console.log("📱 TEST 3: iPhone 13 Pro - Condición buena");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  
  const test3 = {
    deviceModel: "iphone-13-pro",
    deviceStorage: "256GB",
    deviceColor: "Grafito",
    deviceCondition: "Bueno",
    screenCondition: "Rayones Menores",
    bodyCondition: "Rayones Leves",
    batteryHealth: "Bueno",
    camerasWorking: "Todas funcionan",
    buttonsWorking: "Todos",
    speakersWorking: "Perfecto",
    microphoneWorking: "Perfecto",
    faceIdTouchIdWorking: "Funciona",
    chargingPortWorking: "Perfecto",
    wifiWorking: "Perfecto",
    bluetoothWorking: "Perfecto",
    vibrationWorking: "Funciona",
    hasOriginalBox: true,
    hasCharger: false,
    hasCable: false,
    hasEarphones: false
  };

  try {
    const response = await fetch("http://localhost:5000/api/trade-ins/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(test3)
    });

    const result = await response.json();
    
    console.log("Entrada:");
    console.log(`  - Modelo: ${test3.deviceModel}`);
    console.log(`  - Storage: ${test3.deviceStorage}`);
    console.log(`  - Condición: ${test3.deviceCondition}`);
    console.log(`  - Batería: ${test3.batteryHealth}`);
    console.log(`  - Accesorios: Solo caja (+€20)`);
    
    console.log("\nResultado:");
    console.log(`  ✅ Valor Estimado: €${result.estimatedValue}`);
    console.log("\n  Desglose:");
    console.log(`    • Precio base: €${result.breakdown.basePrice}`);
    console.log(`    • Ajuste storage: €${result.breakdown.storageAdjustment}`);
    console.log(`    • Ajuste condición: €${result.breakdown.conditionAdjustment}`);
    console.log(`    • Penalizaciones: -€${result.breakdown.penalties}`);
    console.log(`    • Bonificaciones: +€${result.breakdown.bonuses}`);
    
  } catch (error) {
    console.error("❌ Error en Test 3:", error.message);
  }

  console.log("\n");
  console.log("✅ Tests completados!");
  console.log("\n💡 Nota: Asegúrate de que el servidor esté corriendo en http://localhost:5000");
};

testCalculation();
