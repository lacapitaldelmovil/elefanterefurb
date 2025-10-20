// Script para agregar el campo available_in_regions a productos
const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);

async function addAvailableInRegionsField() {
  try {
    console.log('🔧 Agregando campo available_in_regions a tabla products...');
    
    // Agregar columna si no existe
    await sql`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS available_in_regions text[] 
      DEFAULT ARRAY['spain', 'mexico']::text[] 
      NOT NULL
    `;
    
    console.log('✅ Campo available_in_regions agregado exitosamente');
    
    // Actualizar productos existentes para que estén disponibles en ambas regiones
    const result = await sql`
      UPDATE products 
      SET available_in_regions = ARRAY['spain', 'mexico']::text[]
      WHERE available_in_regions IS NULL
    `;
    
    console.log(`✅ ${result.length} productos actualizados con disponibilidad en ambas regiones`);
    
    // Verificar
    const products = await sql`SELECT id, name, available_in_regions FROM products LIMIT 5`;
    console.log('\n📦 Muestra de productos:');
    products.forEach(p => {
      console.log(`  - ${p.name}: ${p.available_in_regions.join(', ')}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addAvailableInRegionsField()
  .then(() => {
    console.log('\n🎉 Migración completada!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
