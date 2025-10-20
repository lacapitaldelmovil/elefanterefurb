const { drizzle } = require('drizzle-orm/neon-serverless');
const { neon } = require('@neondatabase/serverless');

async function verifyAddOns() {
  const sql = neon(process.env.DATABASE_URL);
  const db = drizzle(sql);

  try {
    // Check if table exists and has data
    const result = await db.execute(`
      SELECT COUNT(*) as count FROM product_add_ons WHERE product_id = 'iphone-8';
    `);
    
    console.log('Add-ons para iPhone 8:', result[0]?.count || 0);

    // Show the actual add-on data
    const addOns = await db.execute(`
      SELECT * FROM product_add_ons WHERE product_id = 'iphone-8';
    `);
    
    console.log('Add-ons encontrados:');
    addOns.forEach(addon => {
      console.log(`- ${addon.name}: €${addon.price_eur} (${addon.category})`);
    });

  } catch (error) {
    console.error('Error verificando add-ons:', error);
  }
}

verifyAddOns();