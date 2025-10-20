const { drizzle } = require('drizzle-orm/neon-serverless');
const { neon } = require('@neondatabase/serverless');

async function migrateAddOns() {
  const sql = neon(process.env.DATABASE_URL);
  const db = drizzle(sql);

  try {
    console.log('Creando tabla product_add_ons...');
    
    // Create the product_add_ons table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS product_add_ons (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id VARCHAR NOT NULL REFERENCES products(id),
        name TEXT NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        price_eur DECIMAL(10, 2) NOT NULL,
        price_mxn DECIMAL(10, 2),
        category TEXT NOT NULL,
        is_available BOOLEAN DEFAULT true NOT NULL,
        display_order INTEGER DEFAULT 0,
        icon TEXT,
        created_at TIMESTAMP DEFAULT now()
      );
    `);

    // Create indexes for better performance
    await db.execute(`
      CREATE INDEX IF NOT EXISTS idx_product_add_ons_product_id ON product_add_ons(product_id);
    `);
    
    await db.execute(`
      CREATE INDEX IF NOT EXISTS idx_product_add_ons_category ON product_add_ons(category);
    `);

    console.log('Tabla product_add_ons creada correctamente ✅');

    // Add a sample battery add-on for iPhone 8
    console.log('Agregando opción de batería para iPhone 8...');
    
    await db.execute(`
      INSERT INTO product_add_ons (product_id, name, description, price, price_eur, price_mxn, category, display_order, icon)
      SELECT 'iphone-8', 'Batería Nueva', 'Opción de batería nueva disponible por €89.99 adicionales', 89.99, 89.99, 1699.99, 'battery', 1, 'battery'
      WHERE NOT EXISTS (
        SELECT 1 FROM product_add_ons WHERE product_id = 'iphone-8' AND category = 'battery'
      );
    `);

    console.log('Opción de batería agregada ✅');

  } catch (error) {
    console.log('Error en la migración:', error);
    process.exit(1);
  }
}

migrateAddOns();