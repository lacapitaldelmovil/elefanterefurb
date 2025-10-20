#!/usr/bin/env node

/**
 * Script para verificar y poblar métodos de envío y pago
 */

const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL || "");

async function main() {
  console.log("\n🔍 Verificando métodos de envío y pago...\n");

  // Verificar métodos de envío
  const shippingMethods = await sql`
    SELECT * FROM shipping_methods ORDER BY region, display_order
  `;
  
  console.log(`📦 Métodos de envío encontrados: ${shippingMethods.length}`);
  shippingMethods.forEach(method => {
    console.log(`   - ${method.name} (${method.region}) - EUR ${method.price_eur} / MXN ${method.price_mxn}`);
  });

  // Verificar métodos de pago
  const paymentMethods = await sql`
    SELECT * FROM payment_methods ORDER BY region, display_order
  `;
  
  console.log(`\n💳 Métodos de pago encontrados: ${paymentMethods.length}`);
  paymentMethods.forEach(method => {
    console.log(`   - ${method.name} (${method.region}) - Fee: ${method.processing_fee}`);
  });

  // Si no hay métodos, poblarlos
  if (shippingMethods.length === 0) {
    console.log("\n⚠️  No hay métodos de envío. Poblando...");
    
    await sql`
      INSERT INTO shipping_methods (name, carrier, region, estimated_days, price_eur, price_mxn, is_active, display_order)
      VALUES
        ('Correos Express', 'Correos', 'spain', '3-5 días laborables', '0', '0', true, 1),
        ('SEUR 24h', 'SEUR', 'spain', '24 horas', '5.90', '0', true, 2),
        ('Fedex Nacional', 'Fedex', 'mexico', '4-7 días', '0', '0', true, 1),
        ('DHL Express', 'DHL', 'mexico', '1-2 días', '0', '150', true, 2)
      ON CONFLICT DO NOTHING
    `;
    
    console.log("✅ Métodos de envío creados");
  }

  if (paymentMethods.length === 0) {
    console.log("\n⚠️  No hay métodos de pago. Poblando...");
    
    await sql`
      INSERT INTO payment_methods (name, type, provider, region, processing_fee, is_active, display_order)
      VALUES
        ('Tarjeta de Crédito/Débito', 'card', 'stripe', 'spain', '0', true, 1),
        ('PayPal', 'wallet', 'paypal', 'spain', '0.034', true, 2),
        ('Bizum', 'wallet', 'bizum', 'spain', '0', true, 3),
        ('Transferencia Bancaria', 'bank_transfer', 'bank', 'spain', '0', true, 4),
        ('Tarjeta de Crédito/Débito', 'card', 'stripe', 'mexico', '0', true, 1),
        ('PayPal', 'wallet', 'paypal', 'mexico', '0.055', true, 2),
        ('OXXO', 'cash', 'conekta', 'mexico', '0.03', true, 3),
        ('Mercado Pago', 'wallet', 'mercadopago', 'mexico', '0.0499', true, 4),
        ('SPEI', 'bank_transfer', 'bank', 'mexico', '0', true, 5)
      ON CONFLICT DO NOTHING
    `;
    
    console.log("✅ Métodos de pago creados");
  }

  // Mostrar resumen final
  console.log("\n📊 Resumen:");
  const finalShipping = await sql`SELECT COUNT(*) as count FROM shipping_methods WHERE is_active = true`;
  const finalPayment = await sql`SELECT COUNT(*) as count FROM payment_methods WHERE is_active = true`;
  
  console.log(`   ✅ ${finalShipping[0].count} métodos de envío activos`);
  console.log(`   ✅ ${finalPayment[0].count} métodos de pago activos`);
  console.log("\n🎉 Verificación completa!\n");
}

main().catch((error) => {
  console.error("❌ Error:", error);
  process.exit(1);
});
