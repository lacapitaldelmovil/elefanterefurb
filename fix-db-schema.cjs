#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function fixSchema() {
  try {
    console.log('🔧 Agregando columnas faltantes a la tabla products...\n');
    
    // Add price_eur column if it doesn't exist
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS price_eur DECIMAL(10, 2) NOT NULL DEFAULT '0';
    `);
    console.log('✅ Columna price_eur agregada');
    
    // Add price_mxn column if it doesn't exist
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS price_mxn DECIMAL(10, 2);
    `);
    console.log('✅ Columna price_mxn agregada');
    
    // Add original_price_eur column if it doesn't exist
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS original_price_eur DECIMAL(10, 2);
    `);
    console.log('✅ Columna original_price_eur agregada');
    
    // Add original_price_mxn column if it doesn't exist
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS original_price_mxn DECIMAL(10, 2);
    `);
    console.log('✅ Columna original_price_mxn agregada');
    
    // Add low_stock_threshold column if it doesn't exist
    await pool.query(`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5;
    `);
    console.log('✅ Columna low_stock_threshold agregada');
    
    // Copy price to price_eur if price_eur is 0
    await pool.query(`
      UPDATE products 
      SET price_eur = price::decimal 
      WHERE price_eur = 0 OR price_eur IS NULL;
    `);
    console.log('✅ Datos migrados de price a price_eur');
    
    // Copy original_price to original_price_eur if needed
    await pool.query(`
      UPDATE products 
      SET original_price_eur = original_price::decimal 
      WHERE original_price IS NOT NULL 
        AND (original_price_eur IS NULL OR original_price_eur = 0);
    `);
    console.log('✅ Datos migrados de original_price a original_price_eur\n');
    
    console.log('🎉 ¡Schema actualizado correctamente!');
    console.log('📱 Ahora los productos deberían cargar sin problemas\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

fixSchema();
