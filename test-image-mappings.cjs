#!/usr/bin/env node
/**
 * Test script para verificar el sistema de gestión de imágenes de iPhone
 * Prueba autenticación admin y acceso a endpoints
 */

const baseURL = "http://localhost:5000";

async function testImageMappingsSystem() {
  console.log("🧪 Testing iPhone Images Management System\n");
  console.log("=" .repeat(60));

  // Paso 1: Login como admin
  console.log("\n1️⃣ Login como admin...");
  
  const loginResponse = await fetch(`${baseURL}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      email: "admin@refurbswap.com",
      password: "admin123"
    })
  });

  if (!loginResponse.ok) {
    console.error("❌ Login falló:", loginResponse.status);
    const error = await loginResponse.text();
    console.error("Error:", error);
    return;
  }

  const sessionCookie = loginResponse.headers.get("set-cookie");
  console.log("✅ Login exitoso");
  console.log("Cookie:", sessionCookie ? "Obtenida" : "No recibida");

  // Paso 2: Verificar usuario actual
  console.log("\n2️⃣ Verificando usuario actual...");
  
  const userResponse = await fetch(`${baseURL}/api/user`, {
    credentials: "include",
    headers: sessionCookie ? { "Cookie": sessionCookie } : {}
  });

  if (!userResponse.ok) {
    console.error("❌ No se pudo obtener usuario:", userResponse.status);
    return;
  }

  const user = await userResponse.json();
  console.log("✅ Usuario autenticado:", user.email);
  console.log("   Es Admin:", user.isAdmin ? "✅ SÍ" : "❌ NO");

  if (!user.isAdmin) {
    console.error("\n⚠️  El usuario no es admin. No puede acceder a image-mappings.");
    return;
  }

  // Paso 3: Obtener mappings existentes
  console.log("\n3️⃣ Obteniendo image mappings existentes...");
  
  const getMappingsResponse = await fetch(`${baseURL}/api/admin/image-mappings`, {
    credentials: "include",
    headers: sessionCookie ? { "Cookie": sessionCookie } : {}
  });

  if (!getMappingsResponse.ok) {
    console.error("❌ Error al obtener mappings:", getMappingsResponse.status);
    const error = await getMappingsResponse.text();
    console.error("Error:", error);
    return;
  }

  const mappings = await getMappingsResponse.json();
  console.log("✅ Mappings obtenidos:", mappings.length);
  
  if (mappings.length > 0) {
    console.log("\n📋 Mappings existentes:");
    mappings.forEach(m => {
      console.log(`   - ${m.model} ${m.color}: ${m.images.length} imágenes (${m.affectedProducts} productos)`);
    });
  } else {
    console.log("   (No hay mappings configurados)");
  }

  // Paso 4: Crear un mapping de prueba
  console.log("\n4️⃣ Creando mapping de prueba...");
  
  const testMapping = {
    model: "iPhone 15 Pro Max",
    color: "Titanio Natural",
    images: [
      "https://via.placeholder.com/400x500?text=iPhone+15+Pro+Max+Natural",
      "https://via.placeholder.com/400x500?text=iPhone+15+Pro+Max+Natural+2"
    ]
  };

  const saveMappingResponse = await fetch(`${baseURL}/api/admin/image-mappings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(sessionCookie ? { "Cookie": sessionCookie } : {})
    },
    credentials: "include",
    body: JSON.stringify(testMapping)
  });

  if (!saveMappingResponse.ok) {
    console.error("❌ Error al guardar mapping:", saveMappingResponse.status);
    const error = await saveMappingResponse.text();
    console.error("Error:", error);
    return;
  }

  const saveResult = await saveMappingResponse.json();
  console.log("✅ Mapping guardado exitosamente");
  console.log(`   Productos actualizados: ${saveResult.affectedProducts}`);

  // Paso 5: Verificar que se guardó
  console.log("\n5️⃣ Verificando mapping guardado...");
  
  const verifyResponse = await fetch(`${baseURL}/api/admin/image-mappings`, {
    credentials: "include",
    headers: sessionCookie ? { "Cookie": sessionCookie } : {}
  });

  if (verifyResponse.ok) {
    const updatedMappings = await verifyResponse.json();
    const found = updatedMappings.find(m => 
      m.model === testMapping.model && m.color === testMapping.color
    );
    
    if (found) {
      console.log("✅ Mapping encontrado en la lista");
      console.log(`   Imágenes: ${found.images.length}`);
      console.log(`   Productos afectados: ${found.affectedProducts}`);
    } else {
      console.log("⚠️  Mapping no encontrado en la lista");
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("✅ Test completado exitosamente");
  console.log("\n📝 Próximos pasos:");
  console.log("   1. Accede a: http://localhost:5000/admin");
  console.log("   2. Ve a la pestaña 'Imágenes iPhone'");
  console.log("   3. Deberías ver el mapping de prueba creado");
  console.log("   4. Puedes crear más mappings desde la interfaz\n");
}

// Ejecutar test
testImageMappingsSystem().catch(error => {
  console.error("\n❌ Error en el test:", error.message);
  process.exit(1);
});
