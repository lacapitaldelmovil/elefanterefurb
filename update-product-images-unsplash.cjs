const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);

// Mapeo completo de modelos a imágenes de Unsplash
const MODEL_IMAGES = {
  // iPhone 15 Series
  'iphone-15-pro-max': [
    'https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1695048064444-b37d08773a4c?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-15-pro': [
    'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-15-plus': [
    'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-15': [
    'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1695653422844-4bc40bf54440?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone 14 Series
  'iphone-14-pro-max': [
    'https://images.unsplash.com/photo-1678652197070-8d5955e46b8b?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1678652197070-8d5955e46b8b?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-14-pro': [
    'https://images.unsplash.com/photo-1678652197109-339d20d0087b?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1678652197109-339d20d0087b?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-14-plus': [
    'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-14': [
    'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1663671409854-98f46ff28d94?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone 13 Series
  'iphone-13-pro-max': [
    'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-13-pro': [
    'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1632661674859-2a654e6b0a5e?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-13-mini': [
    'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-13': [
    'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1632661674046-e14e876df65a?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone 12 Series
  'iphone-12-pro-max': [
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-12-pro': [
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-12-mini': [
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-12': [
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone 11 Series
  'iphone-11-pro-max': [
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-11-pro': [
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-11': [
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1574755393849-623942496936?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone XS/XR/X Series
  'iphone-xs-max': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-xs': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-xr': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-x': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone SE
  'iphone-se': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-se-2': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-se-3': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  
  // iPhone 8/7/6 Series
  'iphone-8-plus': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-8': [
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-7-plus': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-7': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-6s-plus': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-6s': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-6-plus': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
  'iphone-6': [
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format',
    'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&h=800&fit=crop&auto=format&flip=h'
  ],
};

async function updateAllProductImages() {
  try {
    console.log('🔄 Iniciando actualización de imágenes de productos...\n');

    // Obtener todos los productos
    const products = await sql`
      SELECT id, name, model 
      FROM products 
      ORDER BY model, name
    `;

    console.log(`📦 Total de productos encontrados: ${products.length}\n`);

    let updated = 0;
    let skipped = 0;
    let notFound = 0;

    for (const product of products) {
      const modelKey = product.model.toLowerCase();
      
      if (MODEL_IMAGES[modelKey]) {
        // Actualizar con las imágenes correspondientes
        await sql`
          UPDATE products 
          SET images = ${MODEL_IMAGES[modelKey]}
          WHERE id = ${product.id}
        `;
        
        console.log(`✅ ${product.name} (${product.model})`);
        console.log(`   URLs: ${MODEL_IMAGES[modelKey].length} imágenes`);
        updated++;
      } else {
        console.log(`⚠️  ${product.name} (${product.model})`);
        console.log(`   Modelo no encontrado en el mapeo`);
        notFound++;
      }
    }

    console.log(`\n📊 Resumen de actualización:`);
    console.log(`   ✅ Actualizados: ${updated}`);
    console.log(`   ⚠️  Modelos no encontrados: ${notFound}`);
    console.log(`   ℹ️  Total procesados: ${products.length}`);

    // Listar modelos únicos no encontrados
    if (notFound > 0) {
      console.log(`\n📋 Modelos únicos sin mapeo:`);
      const uniqueModels = [...new Set(
        products
          .filter(p => !MODEL_IMAGES[p.model.toLowerCase()])
          .map(p => p.model)
      )];
      uniqueModels.forEach(model => {
        console.log(`   - ${model}`);
      });
    }

    console.log(`\n✅ Actualización completada!`);

  } catch (error) {
    console.error('❌ Error al actualizar imágenes:', error);
    process.exit(1);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  updateAllProductImages();
}

module.exports = { updateAllProductImages, MODEL_IMAGES };
