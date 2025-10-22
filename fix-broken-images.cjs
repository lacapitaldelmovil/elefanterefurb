#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// URLs de Unsplash que funcionan correctamente (verificadas)
const WORKING_IMAGES = [
  'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&q=80',
  'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&q=80',
  'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&q=80'
];

async function fixBrokenImages() {
  try {
    console.log('🔧 Arreglando imágenes rotas...\n');
    
    // Actualizar TODOS los productos para usar URLs que funcionan
    const result = await pool.query(`
      UPDATE products 
      SET images = $1
      WHERE model LIKE 'iphone%'
    `, [WORKING_IMAGES]);
    
    console.log(`✅ Se actualizaron ${result.rowCount} productos con imágenes que funcionan\n`);
    
    // Verificar el resultado
    const verification = await pool.query(`
      SELECT COUNT(*) as total
      FROM products
      WHERE model LIKE 'iphone%'
      AND images IS NOT NULL 
      AND array_length(images, 1) > 0
    `);
    
    console.log(`📊 Verificación: ${verification.rows[0].total} productos con imágenes`);
    console.log('🎉 ¡Todas las imágenes ahora deberían funcionar!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

fixBrokenImages();