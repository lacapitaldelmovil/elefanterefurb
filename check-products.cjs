#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkProducts() {
  try {
    console.log('🔍 Verificando productos en la base de datos...\n');
    
    const countResult = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active,
        COUNT(CASE WHEN is_active = false THEN 1 END) as inactive
      FROM products
    `);
    
    const stats = countResult.rows[0];
    console.log('📊 Estadísticas de productos:');
    console.log(`   Total: ${stats.total}`);
    console.log(`   Activos: ${stats.active}`);
    console.log(`   Inactivos: ${stats.inactive}\n`);
    
    if (stats.active === '0') {
      console.log('⚠️  No hay productos activos en la base de datos\n');
      console.log('💡 Soluciones:');
      console.log('   1. Crear productos desde el panel admin (/admin)');
      console.log('   2. Importar productos desde un archivo');
      console.log('   3. Ejecutar un script de seed\n');
    } else {
      console.log('✅ Hay productos activos en la base de datos\n');
      
      // Mostrar algunos productos de ejemplo
      const sampleResult = await pool.query(`
        SELECT id, name, model, storage, color, price_eur, stock_quantity, is_active
        FROM products
        WHERE is_active = true
        ORDER BY created_at DESC
        LIMIT 5
      `);
      
      console.log('📱 Productos recientes (últimos 5):');
      sampleResult.rows.forEach((p, i) => {
        console.log(`\n${i + 1}. ${p.name}`);
        console.log(`   Modelo: ${p.model} - ${p.storage} - ${p.color}`);
        console.log(`   Precio: €${p.price_eur}`);
        console.log(`   Stock: ${p.stock_quantity}`);
      });
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\n🔧 Posibles causas:');
    console.error('   1. La tabla "products" no existe (ejecuta: npm run db:push)');
    console.error('   2. Problema de conexión con la base de datos');
    console.error('   3. Variable DATABASE_URL no configurada\n');
  } finally {
    await pool.end();
  }
}

checkProducts();
