#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Mapeo de imágenes por modelo y color
const IMAGE_MAPPING = {
  'iphone-15-pro-max': {
    'Titanio Natural': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-naturaltitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-naturaltitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Azul': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-bluetitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-bluetitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Blanco': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-whitetitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-whitetitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Negro': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-blacktitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-max-blacktitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ]
  },
  'iphone-15-pro': {
    'Titanio Natural': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-naturaltitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-naturaltitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Azul': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-bluetitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-bluetitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Blanco': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-whitetitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-whitetitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Titanio Negro': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-blacktitanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-blacktitanium-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ]
  },
  'iphone-15': {
    'Rosa': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pink-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pink-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Amarillo': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-yellow-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-yellow-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Verde': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-green-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-green-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Azul': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-blue-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-blue-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Negro': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-black-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-black-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ]
  },
  'iphone-15-plus': {
    'Rosa': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-pink-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-pink-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Amarillo': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-yellow-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-yellow-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Verde': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-green-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-green-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Azul': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-blue-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-blue-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ],
    'Negro': [
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-black-select?wid=470&hei=556&fmt=png-alpha&.v=1693009279145',
      'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-plus-black-select-202309?wid=470&hei=556&fmt=png-alpha&.v=1693009279145'
    ]
  },
  // Imágenes genéricas para modelos más antiguos (usando Unsplash)
  'default': {
    'Negro': ['https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format', 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format&flip=h'],
    'Blanco': ['https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=470&h=556&fit=crop&auto=format&sat=0.2&brightness=1.2', 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=470&h=556&fit=crop&auto=format&flip=h&sat=0.2&brightness=1.2'],
    'Azul': ['https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=470&h=556&fit=crop&auto=format&sat=1.5&hue=220', 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=470&h=556&fit=crop&auto=format&flip=h&sat=1.5&hue=220'],
    'Rojo': ['https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format&sat=1.5&hue=0', 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format&flip=h&sat=1.5&hue=0'],
    'default': ['https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format', 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=470&h=556&fit=crop&auto=format&flip=h']
  }
};

function getImagesForProduct(model, color) {
  // Buscar en el mapeo específico del modelo
  if (IMAGE_MAPPING[model] && IMAGE_MAPPING[model][color]) {
    return IMAGE_MAPPING[model][color];
  }
  
  // Buscar en el mapeo por defecto por color
  if (IMAGE_MAPPING['default'][color]) {
    return IMAGE_MAPPING['default'][color];
  }
  
  // Imagen por defecto
  return IMAGE_MAPPING['default']['default'];
}

async function updateProductImages() {
  try {
    console.log('🖼️  Actualizando imágenes de productos...\n');
    
    // Obtener todos los productos
    const result = await pool.query(`
      SELECT id, model, color, name
      FROM products
      WHERE is_platform_owned = true
      ORDER BY model, color
    `);
    
    console.log(`📊 Total productos a actualizar: ${result.rows.length}\n`);
    
    let updated = 0;
    let currentModel = '';
    
    for (const product of result.rows) {
      if (currentModel !== product.model) {
        currentModel = product.model;
        console.log(`\n📱 Actualizando ${product.name.split(' ').slice(0, 3).join(' ')}...`);
      }
      
      const images = getImagesForProduct(product.model, product.color);
      
      await pool.query(`
        UPDATE products
        SET images = $1
        WHERE id = $2
      `, [images, product.id]);
      
      updated++;
      console.log(`  ✓ ${product.color} - Imágenes actualizadas`);
    }
    
    console.log(`\n🎉 ¡Completado! Se actualizaron ${updated} productos con las imágenes correctas\n`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

updateProductImages();
