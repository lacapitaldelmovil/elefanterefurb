const { neon } = require('@neondatabase/serverless');

async function migrateRentingAndEnterprise() {
  const sql = neon(process.env.DATABASE_URL);

  try {
    console.log('Verificando/Creando tablas de Renting y Enterprise...\n');
    
    // Create renting_plans table
    console.log('1. Creando tabla renting_plans...');
    await sql(`
      CREATE TABLE IF NOT EXISTS renting_plans (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price_monthly DECIMAL(10, 2) NOT NULL,
        stripe_price_id VARCHAR(100),
        stripe_product_id VARCHAR(100),
        device_model TEXT NOT NULL,
        storage TEXT NOT NULL,
        color TEXT NOT NULL,
        condition TEXT NOT NULL,
        features JSONB,
        minimum_months INTEGER NOT NULL DEFAULT 6,
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT now()
      );
    `);
    console.log('   ✅ Tabla renting_plans creada\n');

    // Create subscriptions table
    console.log('2. Creando tabla subscriptions...');
    await sql(`
      CREATE TABLE IF NOT EXISTS subscriptions (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR NOT NULL REFERENCES users(id),
        plan_id VARCHAR NOT NULL REFERENCES renting_plans(id),
        stripe_subscription_id VARCHAR(100),
        stripe_customer_id VARCHAR(100),
        status TEXT NOT NULL DEFAULT 'active',
        start_date TIMESTAMP NOT NULL DEFAULT now(),
        end_date TIMESTAMP,
        next_billing_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT now()
      );
    `);
    await sql(`
      CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
    `);
    console.log('   ✅ Tabla subscriptions creada\n');

    // Create enterprise_requests table
    console.log('3. Creando tabla enterprise_requests...');
    await sql(`
      CREATE TABLE IF NOT EXISTS enterprise_requests (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        company_name TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        employee_count TEXT NOT NULL,
        interested_devices TEXT,
        estimated_quantity INTEGER NOT NULL,
        message TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT now(),
        updated_at TIMESTAMP DEFAULT now()
      );
    `);
    await sql(`
      CREATE INDEX IF NOT EXISTS idx_enterprise_requests_status ON enterprise_requests(status);
    `);
    console.log('   ✅ Tabla enterprise_requests creada\n');

    // Create enterprise_quotes table
    console.log('4. Creando tabla enterprise_quotes...');
    await sql(`
      CREATE TABLE IF NOT EXISTS enterprise_quotes (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        enterprise_request_id VARCHAR NOT NULL REFERENCES enterprise_requests(id),
        quote_number TEXT NOT NULL UNIQUE,
        items JSON NOT NULL DEFAULT '[]',
        subtotal DECIMAL(10, 2) NOT NULL,
        discount_percentage DECIMAL(5, 2) DEFAULT 0,
        discount_amount DECIMAL(10, 2) DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL,
        validity_days INTEGER DEFAULT 30,
        status TEXT NOT NULL DEFAULT 'draft',
        notes TEXT,
        created_at TIMESTAMP DEFAULT now(),
        updated_at TIMESTAMP DEFAULT now()
      );
    `);
    console.log('   ✅ Tabla enterprise_quotes creada\n');

    // Add sample renting plans
    console.log('5. Agregando planes de renting de ejemplo...');
    
    // Get some product IDs for the plans
    const products = await sql(`
      SELECT DISTINCT model, storage, color, condition 
      FROM products 
      WHERE name ILIKE '%iPhone%' 
      AND condition IN ('A', 'B')
      ORDER BY model, storage DESC
      LIMIT 4;
    `);

    if (products.length > 0) {
      for (let i = 0; i < Math.min(products.length, 4); i++) {
        const product = products[i];
        const features = [
          'Seguro contra daños incluido',
          'Cambio de dispositivo cada 12 meses',
          'Soporte técnico 24/7',
          'Sin permanencia después de 6 meses'
        ];

        const prices = [29.99, 34.99, 39.99, 44.99];
        
        await sql(`
          INSERT INTO renting_plans (device_model, name, description, storage, color, condition, price_monthly, minimum_months, features, is_active)
          SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
          WHERE NOT EXISTS (
            SELECT 1 FROM renting_plans WHERE device_model = $1 AND storage = $4 AND color = $5
          );
        `, [
          product.model,
          `Plan ${product.model} ${product.storage}`,
          `Renting mensual de ${product.model} con todas las ventajas incluidas`,
          product.storage,
          product.color,
          product.condition,
          prices[i],
          6,
          JSON.stringify(features),
          true
        ]);
      }
      console.log(`   ✅ ${products.length} planes de renting agregados\n`);
    } else {
      console.log('   ⚠️  No se encontraron productos para crear planes\n');
    }

    console.log('✅ Migración completada exitosamente!\n');

    // Show summary
    const plansCount = await sql`SELECT COUNT(*) as count FROM renting_plans;`;
    const requestsCount = await sql`SELECT COUNT(*) as count FROM enterprise_requests;`;
    
    console.log('📊 Resumen:');
    console.log(`   - Planes de renting: ${plansCount[0].count}`);
    console.log(`   - Solicitudes empresariales: ${requestsCount[0].count}`);
    
  } catch (error) {
    console.error('❌ Error en la migración:', error);
    process.exit(1);
  }
}

migrateRentingAndEnterprise();
