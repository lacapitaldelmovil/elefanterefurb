#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Mapeo completo de imágenes de Unsplash para todos los modelos de iPhone
const UNSPLASH_IMAGE_MAPPING = {
  // iPhone 8 Series
  'iPhone 8': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&sat=0.8'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.3&brightness=1.1',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.3&brightness=1.2'
    ],
    'Oro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=40&sat=1.2',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=40&sat=1.3'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },
  
  'iPhone 8 Plus': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&brightness=0.95',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&brightness=0.9'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.2&brightness=1.15',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.2&brightness=1.2'
    ],
    'Oro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=35&sat=1.3',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=35&sat=1.4'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone X
  'iPhone X': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.1',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.2',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.25'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone XR
  'iPhone XR': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.15&brightness=1.2',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.15&brightness=1.25'
    ],
    'Azul': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&hue=220&sat=1.5',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&hue=225&sat=1.4'
    ],
    'Rojo': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=0&sat=1.6',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=5&sat=1.5'
    ],
    'Amarillo': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&hue=55&sat=1.8&brightness=1.1',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&hue=60&sat=1.7&brightness=1.05'
    ],
    'Coral': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=15&sat=1.4&brightness=1.05',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=20&sat=1.3&brightness=1.1'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone XS
  'iPhone XS': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.1',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.25',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.3'
    ],
    'Oro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=40&sat=1.3&brightness=1.05',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=45&sat=1.2&brightness=1.1'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone XS Max
  'iPhone XS Max': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.1&brightness=0.95',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05&brightness=0.9'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.3',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.35'
    ],
    'Oro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=40&sat=1.4&brightness=1.05',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&hue=45&sat=1.3&brightness=1.1'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone 11
  'iPhone 11': {
    'Negro': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.3',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.35'
    ],
    'Verde': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=120&sat=1.4',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=125&sat=1.3'
    ],
    'Amarillo': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=55&sat=1.8&brightness=1.1',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=60&sat=1.7&brightness=1.05'
    ],
    'Púrpura': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=280&sat=1.5',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=285&sat=1.4'
    ],
    'Rojo': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=0&sat=1.6',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=5&sat=1.5'
    ],
    'default': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // iPhone 11 Pro
  'iPhone 11 Pro': {
    'Verde Medianoche': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=180&sat=1.3&brightness=0.8',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=185&sat=1.2&brightness=0.75'
    ],
    'Oro': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=40&sat=1.3&brightness=1.1',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&hue=45&sat=1.2&brightness=1.15'
    ],
    'Gris Espacial': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.2&brightness=0.7',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.15&brightness=0.65'
    ],
    'Plata': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.1&brightness=1.4',
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85&sat=0.05&brightness=1.45'
    ],
    'default': [
      'https://images.unsplash.com/photo-1574755393849-623942496936?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  },

  // Fallback genérico para cualquier iPhone
  'default': {
    'Negro': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85',
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85&contrast=1.05'
    ],
    'Blanco': [
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.2&brightness=1.3',
      'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=600&h=600&fit=crop&auto=format&q=85&sat=0.2&brightness=1.35'
    ],
    'default': [
      'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=600&h=600&fit=crop&auto=format&q=85'
    ]
  }
};

function getImagesForProduct(model, color) {
  console.log(`🔍 Buscando imágenes para ${model} - ${color}`);
  
  // Buscar en el mapeo específico del modelo
  if (UNSPLASH_IMAGE_MAPPING[model]) {
    if (UNSPLASH_IMAGE_MAPPING[model][color]) {
      console.log(`✓ Encontrado mapeo específico para ${model} - ${color}`);
      return UNSPLASH_IMAGE_MAPPING[model][color];
    }
    if (UNSPLASH_IMAGE_MAPPING[model]['default']) {
      console.log(`⚠ Usando imagen por defecto del modelo ${model}`);
      return UNSPLASH_IMAGE_MAPPING[model]['default'];
    }
  }
  
  // Buscar en el mapeo por defecto por color
  if (UNSPLASH_IMAGE_MAPPING['default'][color]) {
    console.log(`⚠ Usando mapeo por defecto para color ${color}`);
    return UNSPLASH_IMAGE_MAPPING['default'][color];
  }
  
  // Imagen por defecto
  console.log(`❌ Sin mapeo específico, usando imagen genérica`);
  return UNSPLASH_IMAGE_MAPPING['default']['default'];
}

async function fixConfiguratorImages() {
  try {
    console.log('🔧 Arreglando imágenes del configurador...\n');
    
    // Obtener productos problemáticos (sin imágenes o con URLs de Apple que fallan)
    const result = await pool.query(`
      SELECT id, model, color, name, images
      FROM products
      WHERE model LIKE '%iPhone%'
      AND (
        images IS NULL 
        OR array_length(images, 1) IS NULL
        OR array_length(images, 1) = 0
        OR array_to_string(images, ',') LIKE '%store.storeimages.cdn-apple.com%'
      )
      ORDER BY model, color
    `);
    
    console.log(`📊 Productos a arreglar: ${result.rows.length}\n`);
    
    if (result.rows.length === 0) {
      console.log('✅ ¡Todos los productos ya tienen imágenes válidas!');
      return;
    }
    
    let updated = 0;
    let currentModel = '';
    
    for (const product of result.rows) {
      if (currentModel !== product.model) {
        currentModel = product.model;
        console.log(`\n📱 Procesando ${product.model}...`);
      }
      
      const images = getImagesForProduct(product.model, product.color);
      
      await pool.query(`
        UPDATE products
        SET images = $1
        WHERE id = $2
      `, [images, product.id]);
      
      updated++;
      console.log(`  ✓ ${product.color} - ${images.length} imágenes asignadas`);
    }
    
    console.log(`\n🎉 ¡Completado! Se actualizaron ${updated} productos con imágenes de Unsplash\n`);
    
    // Verificar el resultado
    console.log('🔍 Verificando configurador...');
    const verification = await pool.query(`
      SELECT model, COUNT(*) as total, 
             COUNT(CASE WHEN images IS NOT NULL AND array_length(images, 1) > 0 THEN 1 END) as with_images
      FROM products
      WHERE model LIKE '%iPhone%'
      GROUP BY model
      ORDER BY model
    `);
    
    console.log('\n📊 Estado actual por modelo:');
    verification.rows.forEach(row => {
      const percentage = ((row.with_images / row.total) * 100).toFixed(1);
      console.log(`  ${row.model}: ${row.with_images}/${row.total} (${percentage}%) con imágenes`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

fixConfiguratorImages();