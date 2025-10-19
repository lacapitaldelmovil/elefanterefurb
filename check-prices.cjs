#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkPrices() {
  try {
    console.log('🔍 Verificando precios...\n');
    
    const result = await pool.query(`
      SELECT id, name, price, price_eur, stock_quantity
      FROM products
      WHERE is_active = true
      ORDER BY created_at DESC
      LIMIT 10
    `);
    
    console.log('📊 Primeros 10 productos:');
    result.rows.forEach((p, i) => {
      console.log(`\n${i + 1}. ${p.name}`);
      console.log(`   price: ${p.price}`);
      console.log(`   price_eur: ${p.price_eur}`);
      console.log(`   stock: ${p.stock_quantity}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkPrices();
