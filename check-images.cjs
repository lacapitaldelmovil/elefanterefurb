const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);

async function checkImages() {
  try {
    console.log('🔍 Verificando imágenes en productos...\n');

    // Obtener productos con sus imágenes
    const products = await sql`
      SELECT id, name, model, storage, color, images 
      FROM products 
      ORDER BY created_at DESC
      LIMIT 20
    `;

    console.log(`📊 Total de productos verificados: ${products.length}\n`);

    let withImages = 0;
    let withoutImages = 0;

    products.forEach((product, index) => {
      const hasImages = product.images && Array.isArray(product.images) && product.images.length > 0;
      
      if (hasImages) {
        withImages++;
      } else {
        withoutImages++;
      }

      const status = hasImages ? '✅' : '❌';
      console.log(`${status} ${index + 1}. ${product.name}`);
      console.log(`   Modelo: ${product.model} - ${product.storage} - ${product.color}`);
      
      if (hasImages) {
        console.log(`   Imágenes (${product.images.length}): ${product.images.slice(0, 2).join(', ')}`);
        if (product.images.length > 2) {
          console.log(`   ... y ${product.images.length - 2} más`);
        }
      } else {
        console.log(`   ⚠️  Sin imágenes - Se usará fallback de Apple`);
      }
      console.log('');
    });

    console.log(`\n📈 Resumen:`);
    console.log(`   ✅ Con imágenes: ${withImages}`);
    console.log(`   ❌ Sin imágenes: ${withoutImages}`);
    console.log(`   📊 Porcentaje con imágenes: ${((withImages / products.length) * 100).toFixed(1)}%`);

    // Verificar un producto específico de iPhone 15
    console.log(`\n\n🔎 Buscando productos iPhone 15...`);
    const iphone15 = await sql`
      SELECT id, name, model, storage, color, images 
      FROM products 
      WHERE name ILIKE '%iPhone 15%'
      LIMIT 5
    `;

    if (iphone15.length > 0) {
      console.log(`\nEncontrados ${iphone15.length} iPhone 15:`);
      iphone15.forEach((p, i) => {
        const hasImages = p.images && Array.isArray(p.images) && p.images.length > 0;
        console.log(`\n${i + 1}. ${p.name} - ${p.storage} - ${p.color}`);
        console.log(`   ${hasImages ? '✅ Con imágenes' : '❌ Sin imágenes'}`);
        if (hasImages) {
          console.log(`   URLs: ${p.images.join('\n         ')}`);
        }
      });
    } else {
      console.log('No se encontraron iPhone 15 en la base de datos');
    }

  } catch (error) {
    console.error('❌ Error al verificar imágenes:', error);
    process.exit(1);
  }
}

checkImages();
