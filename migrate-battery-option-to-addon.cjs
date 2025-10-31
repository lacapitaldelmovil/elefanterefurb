const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/refurbswap'
});

async function migrateBatteryOption() {
  try {
    console.log('🔄 Migrando opción de batería nueva de specs a add-ons...\n');

    // 1. Get all products that have newBatteryOption in specs
    const productsResult = await pool.query(`
      SELECT id, name, model, specs
      FROM products
      WHERE specs::jsonb ? 'newBatteryOption'
      ORDER BY name
    `);

    console.log(`📦 Encontrados ${productsResult.rows.length} productos con opción de batería en specs\n`);

    if (productsResult.rows.length === 0) {
      console.log('✅ No hay productos que migrar');
      return;
    }

    let addOnsCreated = 0;
    let specsUpdated = 0;

    for (const product of productsResult.rows) {
      const specs = product.specs;
      const batteryOption = specs.newBatteryOption;
      const grade = specs.grade;

      if (!batteryOption) continue;

      // 2. Check if add-on already exists for this product
      const existingAddon = await pool.query(`
        SELECT id FROM product_add_ons
        WHERE product_id = $1 AND name = 'Batería Nueva 100%'
      `, [product.id]);

      if (existingAddon.rows.length === 0) {
        // 3. Create the add-on
        const price = batteryOption.price || 89.99;
        await pool.query(`
          INSERT INTO product_add_ons (
            product_id,
            name,
            description,
            price,
            price_eur,
            price_mxn,
            category,
            is_available,
            display_order,
            icon
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [
          product.id,
          'Batería Nueva 100%',
          batteryOption.description || 'Batería nueva 100% de salud instalada por técnicos certificados',
          price.toString(),
          price.toString(),
          (price * 20).toFixed(2), // Convert EUR to MXN (approximate)
          'battery',
          batteryOption.available !== false,
          1, // Display first
          'battery'
        ]);

        addOnsCreated++;
        console.log(`  ✓ Add-on creado para: ${product.name}`);
      } else {
        console.log(`  ⚠ Add-on ya existe para: ${product.name}`);
      }

      // 4. Update specs to remove newBatteryOption but keep grade info
      const newSpecs = { ...specs };
      delete newSpecs.newBatteryOption;

      // Keep only grade if it exists, otherwise keep other specs
      const finalSpecs = grade ? { grade } : {};
      
      // Preserve any other specs that aren't newBatteryOption
      Object.keys(newSpecs).forEach(key => {
        if (key !== 'grade' && key !== 'newBatteryOption') {
          finalSpecs[key] = newSpecs[key];
        }
      });

      await pool.query(`
        UPDATE products
        SET specs = $1
        WHERE id = $2
      `, [JSON.stringify(finalSpecs), product.id]);

      specsUpdated++;
    }

    console.log(`\n📊 Resumen de migración:`);
    console.log(`   ✅ Add-ons creados: ${addOnsCreated}`);
    console.log(`   ✅ Specs actualizados: ${specsUpdated}`);
    console.log(`\n🎉 ¡Migración completada!\n`);

    // Show some examples
    const exampleAddOns = await pool.query(`
      SELECT p.name, p.model, pa.name as addon_name, pa.price_eur, pa.is_available
      FROM product_add_ons pa
      JOIN products p ON p.id = pa.product_id
      WHERE pa.name = 'Batería Nueva 100%'
      LIMIT 5
    `);

    console.log('📋 Ejemplos de add-ons creados:');
    exampleAddOns.rows.forEach(row => {
      console.log(`   • ${row.name} - ${row.addon_name} (€${row.price_eur}) - ${row.is_available ? 'Disponible' : 'No disponible'}`);
    });

  } catch (error) {
    console.error('❌ Error durante la migración:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

migrateBatteryOption();
