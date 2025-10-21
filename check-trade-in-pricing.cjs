const { Pool } = require('pg');

async function checkPricing() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL
  });

  try {
    // Check if pricing config exists
    const result = await pool.query('SELECT COUNT(*) as count FROM trade_in_pricing_config');
    console.log(`📊 Total configuraciones de precios: ${result.rows[0].count}`);

    if (result.rows[0].count > 0) {
      const configs = await pool.query('SELECT device_model, base_price_eur FROM trade_in_pricing_config LIMIT 10');
      console.log('\n✅ Configuraciones encontradas:');
      configs.rows.forEach(row => {
        console.log(`  - ${row.device_model}: €${row.base_price_eur}`);
      });
    } else {
      console.log('\n❌ No hay configuraciones de precios. Necesitas crearlas.');
      console.log('\nPara crear configuraciones, ejecuta:');
      console.log('  node create-trade-in-pricing.cjs');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkPricing();
