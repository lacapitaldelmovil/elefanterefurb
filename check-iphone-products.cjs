const { neon } = require('@neondatabase/serverless');

async function checkProducts() {
  const sql = neon(process.env.DATABASE_URL);

  try {
    console.log('Productos disponibles:');
    
    const products = await sql(`
      SELECT id, name FROM products 
      WHERE name ILIKE '%iphone%8%' OR name ILIKE '%8%iphone%'
      ORDER BY name;
    `);
    
    if (products.length === 0) {
      console.log('No se encontraron productos iPhone 8');
      
      // Show all products to find the correct ID
      const allProducts = await sql(`
        SELECT id, name FROM products 
        ORDER BY name
        LIMIT 10;
      `);
      
      console.log('\nPrimeros 10 productos:');
      allProducts.forEach(product => {
        console.log(`- ${product.id}: ${product.name}`);
      });
    } else {
      console.log('Productos iPhone 8 encontrados:');
      products.forEach(product => {
        console.log(`- ${product.id}: ${product.name}`);
      });
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

checkProducts();