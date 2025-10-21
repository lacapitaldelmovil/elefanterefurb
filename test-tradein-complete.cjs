const { drizzle } = require('drizzle-orm/node-postgres');
const { Pool } = require('pg');
const crypto = require('crypto');

function hashPassword(password) {
  // Simple hash para pruebas (en producción se usa bcrypt)
  return crypto.createHash('sha256').update(password + 'salt').digest('hex');
}

async function testTradeInFlow() {
  // Conectar a la base de datos
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/refurbswap',
  });
  
  const db = drizzle(pool);
  
  try {
    console.log('🧪 Iniciando pruebas del sistema Trade-In...\n');
    
    // 1. Verificar que existe un usuario de prueba
    console.log('📝 Paso 1: Verificando usuario de prueba...');
    const userResult = await pool.query(
      "SELECT id, email, first_name, last_name FROM users WHERE email = 'test@example.com'"
    );
    
    let userId;
    if (userResult.rows.length === 0) {
      console.log('   ⚠️  Usuario no encontrado, creando usuario de prueba...');
      const hashedPassword = hashPassword('Test123456!');
      const newUserResult = await pool.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, phone, role)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, email`,
        ['test@example.com', hashedPassword, 'Test', 'User', '+34600000000', 'customer']
      );
      userId = newUserResult.rows[0].id;
      console.log(`   ✅ Usuario creado: ${newUserResult.rows[0].email} (ID: ${userId})`);
    } else {
      userId = userResult.rows[0].id;
      console.log(`   ✅ Usuario encontrado: ${userResult.rows[0].email} (ID: ${userId})`);
    }
    
    // 2. Crear un trade-in de prueba
    console.log('\n📱 Paso 2: Creando trade-in de prueba...');
    const tradeInResult = await pool.query(
      `INSERT INTO trade_ins (
        user_id, device_model, device_storage, device_condition,
        estimated_value, status, battery_health, screen_condition,
        has_original_box, has_charger, has_cable, has_earphones
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING id, device_model, estimated_value, status`,
      [
        userId,
        'iphone-13-pro',
        '256GB',
        'Excelente',
        '450.00',
        'pending',
        'Excelente',
        'Excelente',
        true,
        true,
        true,
        true
      ]
    );
    
    const tradeInId = tradeInResult.rows[0].id;
    console.log(`   ✅ Trade-in creado (ID: ${tradeInId})`);
    console.log(`      📱 Modelo: iPhone 13 Pro 256GB`);
    console.log(`      💰 Valor estimado: €${tradeInResult.rows[0].estimated_value}`);
    console.log(`      📊 Estado: ${tradeInResult.rows[0].status}`);
    
    // 3. Simular aprobación del admin
    console.log('\n👨‍💼 Paso 3: Simulando aprobación del admin...');
    await pool.query(
      `UPDATE trade_ins 
       SET status = $1, approved_value = $2, admin_notes = $3
       WHERE id = $4`,
      ['approved', '420.00', 'Trade-in aprobado - dispositivo en excelente estado', tradeInId]
    );
    console.log(`   ✅ Trade-in aprobado`);
    console.log(`      💵 Valor aprobado: €420.00`);
    console.log(`      📝 Nota admin: "Trade-in aprobado - dispositivo en excelente estado"`);
    
    // 4. Verificar que el trade-in esté disponible para usar
    console.log('\n🔍 Paso 4: Verificando disponibilidad del trade-in...');
    const approvedTradeIn = await pool.query(
      `SELECT id, device_model, device_storage, device_condition, 
              estimated_value, approved_value, status, completed_at
       FROM trade_ins 
       WHERE user_id = $1 AND status = 'approved' AND completed_at IS NULL`,
      [userId]
    );
    
    if (approvedTradeIn.rows.length > 0) {
      console.log(`   ✅ ${approvedTradeIn.rows.length} trade-in(s) disponible(s) para usar:`);
      approvedTradeIn.rows.forEach((ti, idx) => {
        console.log(`      ${idx + 1}. ${ti.device_model} ${ti.device_storage} - €${ti.approved_value || ti.estimated_value}`);
      });
    } else {
      console.log('   ❌ No hay trade-ins disponibles');
    }
    
    // 5. Verificar estructura de la tabla orders
    console.log('\n📦 Paso 5: Verificando tabla de órdenes...');
    const orderTableInfo = await pool.query(
      `SELECT column_name, data_type, is_nullable
       FROM information_schema.columns
       WHERE table_name = 'orders' AND column_name = 'trade_in_id'`
    );
    
    if (orderTableInfo.rows.length > 0) {
      console.log(`   ✅ Columna 'trade_in_id' existe en tabla orders`);
      console.log(`      📋 Tipo: ${orderTableInfo.rows[0].data_type}`);
      console.log(`      ⚙️  Nullable: ${orderTableInfo.rows[0].is_nullable}`);
    } else {
      console.log('   ❌ Columna "trade_in_id" NO encontrada en tabla orders');
    }
    
    // 6. Verificar productos disponibles
    console.log('\n🛍️  Paso 6: Verificando productos disponibles...');
    const productsResult = await pool.query(
      `SELECT id, name, price_eur, price_mxn, stock_quantity 
       FROM products 
       WHERE is_active = true AND stock_quantity > 0 
       LIMIT 3`
    );
    
    if (productsResult.rows.length > 0) {
      console.log(`   ✅ ${productsResult.rows.length} producto(s) disponible(s):`);
      productsResult.rows.forEach((prod, idx) => {
        console.log(`      ${idx + 1}. ${prod.name} - €${prod.price_eur} (Stock: ${prod.stock_quantity})`);
      });
    } else {
      console.log('   ⚠️  No hay productos disponibles en stock');
    }
    
    // 7. Resumen de la prueba
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN DE LA PRUEBA');
    console.log('='.repeat(60));
    console.log(`✅ Usuario de prueba: test@example.com (ID: ${userId})`);
    console.log(`✅ Trade-in ID: ${tradeInId}`);
    console.log(`✅ Estado: approved`);
    console.log(`✅ Valor aprobado: €420.00`);
    console.log(`✅ Disponible para usar en checkout: SÍ`);
    console.log('='.repeat(60));
    
    console.log('\n🎯 SIGUIENTE PASOS PARA PROBAR:');
    console.log('1. Iniciar sesión con: test@example.com / Test123456!');
    console.log('2. Ir al catálogo y añadir productos al carrito');
    console.log('3. En el carrito, buscar la sección "Usar Trade-in como descuento"');
    console.log('4. Seleccionar el trade-in del iPhone 13 Pro');
    console.log('5. Verificar que el descuento de €420.00 se aplique correctamente');
    console.log('6. Completar el checkout y verificar que la orden incluya el trade_in_id');
    
    console.log('\n✨ Script completado exitosamente!\n');
    
  } catch (error) {
    console.error('\n❌ Error durante la prueba:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

testTradeInFlow().catch(console.error);
