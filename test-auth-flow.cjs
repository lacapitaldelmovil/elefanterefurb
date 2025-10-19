// Test script para verificar el flujo de autenticación
const { scrypt, randomBytes, timingSafeEqual } = require("crypto");
const { promisify } = require("util");
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied, stored) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = await scryptAsync(supplied, salt, 64);
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

async function testAuthFlow() {
  console.log("🔍 Iniciando prueba de flujo de autenticación...\n");

  try {
    // 1. Verificar conexión a BD
    console.log("1️⃣ Probando conexión a base de datos...");
    const result = await pool.query("SELECT NOW() as now");
    console.log("✅ Conexión exitosa:", result.rows[0].now);

    // 2. Verificar tabla users
    console.log("\n2️⃣ Verificando tabla users...");
    const tableCheck = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'users'
    `);
    
    if (tableCheck.rows.length === 0) {
      console.log("❌ La tabla 'users' NO EXISTE");
      console.log("🔧 Ejecuta: npm run db:push");
      return;
    }
    console.log("✅ Tabla 'users' existe");

    // 3. Verificar columnas de la tabla
    console.log("\n3️⃣ Verificando estructura de tabla users...");
    const columns = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `);
    console.log("Columnas encontradas:");
    columns.rows.forEach(col => {
      console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });

    // 4. Probar hash de contraseña
    console.log("\n4️⃣ Probando generación de hash...");
    const testPassword = "test123";
    const hash = await hashPassword(testPassword);
    console.log("✅ Hash generado:", hash.substring(0, 50) + "...");

    // 5. Probar comparación de contraseñas
    console.log("\n5️⃣ Probando comparación de contraseñas...");
    const isValid = await comparePasswords(testPassword, hash);
    console.log(isValid ? "✅ Comparación correcta" : "❌ Comparación falló");

    // 6. Intentar crear un usuario de prueba
    console.log("\n6️⃣ Intentando crear usuario de prueba...");
    const testEmail = `test${Date.now()}@ejemplo.com`;
    
    try {
      const insertResult = await pool.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, phone, is_admin, role, is_vendor_verified)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, email, first_name, last_name
      `, [testEmail, hash, "Test", "User", null, false, "customer", false]);
      
      console.log("✅ Usuario creado exitosamente:");
      console.log("   ID:", insertResult.rows[0].id);
      console.log("   Email:", insertResult.rows[0].email);
      console.log("   Nombre:", insertResult.rows[0].first_name, insertResult.rows[0].last_name);

      // 7. Intentar buscar el usuario
      console.log("\n7️⃣ Buscando usuario por email...");
      const userResult = await pool.query(`
        SELECT * FROM users WHERE email = $1
      `, [testEmail]);

      if (userResult.rows.length > 0) {
        console.log("✅ Usuario encontrado");
        const user = userResult.rows[0];
        
        // 8. Verificar login
        console.log("\n8️⃣ Probando validación de contraseña...");
        const loginValid = await comparePasswords(testPassword, user.password_hash);
        console.log(loginValid ? "✅ Login funcionaría correctamente" : "❌ Login fallaría");
      } else {
        console.log("❌ Usuario NO encontrado después de inserción");
      }

      // 9. Limpiar - eliminar usuario de prueba
      console.log("\n9️⃣ Limpiando usuario de prueba...");
      await pool.query(`DELETE FROM users WHERE email = $1`, [testEmail]);
      console.log("✅ Usuario de prueba eliminado");

    } catch (insertError) {
      console.log("❌ Error al crear usuario:", insertError.message);
      console.log("Código de error:", insertError.code);
      console.log("Detalle:", insertError.detail);
    }

    console.log("\n✅ Prueba completada");

  } catch (error) {
    console.error("❌ Error en la prueba:", error.message);
    console.error("Stack:", error.stack);
  } finally {
    await pool.end();
  }
}

testAuthFlow();
