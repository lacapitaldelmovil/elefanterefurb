const { neon } = require('@neondatabase/serverless');

async function addProductAddOnsTable() {
  const sql = neon(process.env.DATABASE_URL);

  try {
    console.log('Verificando si la tabla product_add_ons ya existe...');
    
    // Check if table already exists
    const checkTable = await sql(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'product_add_ons'
      );
    `);
    
    if (checkTable[0].exists) {
      console.log('La tabla product_add_ons ya existe ✅');
    } else {
      console.log('Creando tabla product_add_ons...');
      
      // Create the product_add_ons table
      await sql(`
        CREATE TABLE product_add_ons (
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
      await sql(`
        CREATE INDEX idx_product_add_ons_product_id ON product_add_ons(product_id);
      `);
      
      await sql(`
        CREATE INDEX idx_product_add_ons_category ON product_add_ons(category);
      `);

      console.log('Tabla product_add_ons creada correctamente ✅');
    }

    // Check if iPhone 8 battery add-on exists
    const existingAddOn = await sql(`
      SELECT COUNT(*) as count FROM product_add_ons 
      WHERE product_id = 'a762bb10-d441-4b67-b7d4-33b1b4a5d410' AND category = 'battery';
    `);

    if (existingAddOn[0].count > 0) {
      console.log('Opción de batería para iPhone 8 ya existe ✅');
    } else {
      console.log('Agregando opción de batería para iPhone 8...');
      
      await sql(`
        INSERT INTO product_add_ons 
        (product_id, name, description, price, price_eur, price_mxn, category, display_order, icon)
        VALUES 
        ('a762bb10-d441-4b67-b7d4-33b1b4a5d410', 'Batería Nueva', 'Opción de batería nueva disponible por €89.99 adicionales', 89.99, 89.99, 1699.99, 'battery', 1, 'battery');
      `);

      console.log('Opción de batería agregada ✅');
    }

    // Show the add-ons for iPhone 8
    const addOns = await sql(`
      SELECT * FROM product_add_ons WHERE product_id = 'a762bb10-d441-4b67-b7d4-33b1b4a5d410';
    `);
    
    console.log('\nAdd-ons disponibles para iPhone 8:');
    addOns.forEach(addon => {
      console.log(`- ${addon.name}: €${addon.price_eur} (${addon.category})`);
    });

  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

addProductAddOnsTable();