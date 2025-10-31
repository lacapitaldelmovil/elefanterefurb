const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/refurbswap'
});

async function cleanGradeFromSpecs() {
  try {
    console.log('🧹 Limpiando información de "Grade" de las especificaciones...\n');

    // Get all products that have grade in specs
    const productsResult = await pool.query(`
      SELECT id, name, model, condition, specs
      FROM products
      WHERE specs::jsonb ? 'grade'
      ORDER BY name
    `);

    console.log(`📦 Encontrados ${productsResult.rows.length} productos con información de Grade en specs\n`);

    if (productsResult.rows.length === 0) {
      console.log('✅ No hay productos que limpiar');
      return;
    }

    let specsUpdated = 0;

    for (const product of productsResult.rows) {
      const specs = product.specs;
      
      // Remove grade from specs since it's already in the condition field
      const newSpecs = { ...specs };
      delete newSpecs.grade;

      // If specs is now empty, set it to an empty object
      const finalSpecs = Object.keys(newSpecs).length > 0 ? newSpecs : {};

      await pool.query(`
        UPDATE products
        SET specs = $1
        WHERE id = $2
      `, [JSON.stringify(finalSpecs), product.id]);

      specsUpdated++;
      
      if (specsUpdated % 100 === 0) {
        console.log(`  ⏳ Procesados ${specsUpdated} productos...`);
      }
    }

    console.log(`\n📊 Resumen de limpieza:`);
    console.log(`   ✅ Specs actualizados: ${specsUpdated}`);
    console.log(`\n🎉 ¡Limpieza completada!\n`);

    // Show some examples
    const exampleProducts = await pool.query(`
      SELECT name, model, condition, specs
      FROM products
      WHERE specs IS NOT NULL
      LIMIT 5
    `);

    console.log('📋 Ejemplos de productos actualizados:');
    exampleProducts.rows.forEach(row => {
      const specsStr = JSON.stringify(row.specs);
      console.log(`   • ${row.name} (${row.model}) - Condición: ${row.condition} - Specs: ${specsStr}`);
    });

  } catch (error) {
    console.error('❌ Error durante la limpieza:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

cleanGradeFromSpecs();
