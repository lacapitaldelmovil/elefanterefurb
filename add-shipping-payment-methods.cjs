const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  console.log('🚀 Creando tablas shipping_methods y payment_methods...\n');

  try {
    // Create shipping_methods table
    await sql`
      CREATE TABLE IF NOT EXISTS shipping_methods (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        carrier TEXT NOT NULL,
        description TEXT,
        region TEXT NOT NULL,
        estimated_days INTEGER NOT NULL,
        price DECIMAL(10, 2) NOT NULL DEFAULT 0,
        price_eur DECIMAL(10, 2) NOT NULL DEFAULT 0,
        price_mxn DECIMAL(10, 2),
        tracking_available BOOLEAN DEFAULT true,
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER DEFAULT 0,
        icon TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;
    console.log('✅ Tabla shipping_methods creada');

    // Create payment_methods table
    await sql`
      CREATE TABLE IF NOT EXISTS payment_methods (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        provider TEXT,
        description TEXT,
        region TEXT NOT NULL,
        processing_fee DECIMAL(5, 2) DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        display_order INTEGER DEFAULT 0,
        icon TEXT,
        config JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;
    console.log('✅ Tabla payment_methods creada');

    // Add new fields to orders table
    await sql`
      ALTER TABLE orders 
      ADD COLUMN IF NOT EXISTS shipping_method_id VARCHAR,
      ADD COLUMN IF NOT EXISTS payment_method_id VARCHAR,
      ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(10, 2) DEFAULT 0
    `;
    console.log('✅ Campos añadidos a tabla orders');

    // Insert default shipping methods
    await sql`
      INSERT INTO shipping_methods (name, carrier, description, region, estimated_days, price_eur, price_mxn, display_order)
      VALUES 
        ('Envío Estándar España', 'correos', 'Entrega en 3-5 días laborables', 'spain', 4, 0, 0, 1),
        ('Envío Express España', 'seur', 'Entrega en 24-48 horas', 'spain', 1, 0, 0, 2),
        ('Envío Estándar México', 'estafeta', 'Entrega en 3-5 días laborables', 'mexico', 4, 0, 0, 1),
        ('Envío Express México', 'fedex', 'Entrega en 24-48 horas', 'mexico', 1, 0, 0, 2)
      ON CONFLICT DO NOTHING
    `;
    console.log('✅ Métodos de envío por defecto insertados');

    // Insert default payment methods
    await sql`
      INSERT INTO payment_methods (name, type, provider, description, region, processing_fee, display_order)
      VALUES 
        ('Tarjeta de Crédito/Débito', 'card', 'stripe', 'Pago seguro con Visa, Mastercard, Amex', 'both', 0, 1),
        ('PayPal', 'paypal', 'paypal', 'Paga con tu cuenta de PayPal', 'both', 0, 2),
        ('OXXO', 'cash', 'conekta', 'Paga en efectivo en tiendas OXXO', 'mexico', 0, 3),
        ('Transferencia Bancaria', 'transfer', NULL, 'Transferencia o depósito bancario', 'both', 0, 4)
      ON CONFLICT DO NOTHING
    `;
    console.log('✅ Métodos de pago por defecto insertados');

    // Verificar los datos insertados
    const shippingMethods = await sql`SELECT id, name, region FROM shipping_methods`;
    console.log(`\n📦 Métodos de envío disponibles: ${shippingMethods.length}`);
    shippingMethods.forEach(m => console.log(`  - ${m.name} (${m.region})`));

    const paymentMethods = await sql`SELECT id, name, region FROM payment_methods`;
    console.log(`\n💳 Métodos de pago disponibles: ${paymentMethods.length}`);
    paymentMethods.forEach(m => console.log(`  - ${m.name} (${m.region})`));

    console.log('\n✅ Migración completada exitosamente!');
  } catch (error) {
    console.error('❌ Error en migración:', error);
    process.exit(1);
  }
}

migrate();
