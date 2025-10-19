#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Definición de modelos con precios base
const MODELS = {
  'iPhone 15 Pro Max': { model: 'iphone-15-pro-max', basePrice: 1200, category: 'flagship' },
  'iPhone 15 Pro': { model: 'iphone-15-pro', basePrice: 1050, category: 'flagship' },
  'iPhone 15 Plus': { model: 'iphone-15-plus', basePrice: 900, category: 'premium' },
  'iPhone 15': { model: 'iphone-15', basePrice: 850, category: 'premium' },
  'iPhone 14 Pro Max': { model: 'iphone-14-pro-max', basePrice: 950, category: 'cameras' },
  'iPhone 14 Pro': { model: 'iphone-14-pro', basePrice: 850, category: 'cameras' },
  'iPhone 14 Plus': { model: 'iphone-14-plus', basePrice: 700, category: 'budget' },
  'iPhone 14': { model: 'iphone-14', basePrice: 650, category: 'budget' },
  'iPhone 13 Pro Max': { model: 'iphone-13-pro-max', basePrice: 800, category: 'cameras' },
  'iPhone 13 Pro': { model: 'iphone-13-pro', basePrice: 700, category: 'cameras' },
  'iPhone 13': { model: 'iphone-13', basePrice: 550, category: 'budget' },
  'iPhone 13 mini': { model: 'iphone-13-mini', basePrice: 500, category: 'budget' },
  'iPhone 12 Pro Max': { model: 'iphone-12-pro-max', basePrice: 650, category: 'cameras' },
  'iPhone 12 Pro': { model: 'iphone-12-pro', basePrice: 550, category: 'cameras' },
  'iPhone 12': { model: 'iphone-12', basePrice: 450, category: 'budget' },
  'iPhone 12 mini': { model: 'iphone-12-mini', basePrice: 400, category: 'budget' },
  'iPhone 11 Pro Max': { model: 'iphone-11-pro-max', basePrice: 500, category: 'cameras' },
  'iPhone 11 Pro': { model: 'iphone-11-pro', basePrice: 450, category: 'cameras' },
  'iPhone 11': { model: 'iphone-11', basePrice: 350, category: 'budget' },
  'iPhone XS Max': { model: 'iphone-xs-max', basePrice: 350, category: 'budget' },
  'iPhone XS': { model: 'iphone-xs', basePrice: 300, category: 'budget' },
  'iPhone XR': { model: 'iphone-xr', basePrice: 280, category: 'budget' },
};

// Configuraciones de almacenamiento con multiplicadores de precio
const STORAGE_OPTIONS = {
  '64GB': { multiplier: 0.85, available: ['iPhone 11', 'iPhone XR', 'iPhone XS', 'iPhone XS Max', 'iPhone 12 mini', 'iPhone 12'] },
  '128GB': { multiplier: 1.0, available: 'all' },
  '256GB': { multiplier: 1.15, available: 'all' },
  '512GB': { multiplier: 1.35, available: ['iPhone 13 Pro', 'iPhone 13 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Pro Max'] },
  '1TB': { multiplier: 1.60, available: ['iPhone 14 Pro Max', 'iPhone 15 Pro Max'] },
};

// Colores disponibles por modelo
const COLORS = {
  'iPhone 15 Pro Max': ['Titanio Natural', 'Titanio Azul', 'Titanio Blanco', 'Titanio Negro'],
  'iPhone 15 Pro': ['Titanio Natural', 'Titanio Azul', 'Titanio Blanco', 'Titanio Negro'],
  'iPhone 15 Plus': ['Rosa', 'Amarillo', 'Verde', 'Azul', 'Negro'],
  'iPhone 15': ['Rosa', 'Amarillo', 'Verde', 'Azul', 'Negro'],
  'iPhone 14 Pro Max': ['Morado', 'Dorado', 'Plata', 'Negro'],
  'iPhone 14 Pro': ['Morado', 'Dorado', 'Plata', 'Negro'],
  'iPhone 14 Plus': ['Morado', 'Rojo', 'Starlight', 'Midnight', 'Azul'],
  'iPhone 14': ['Morado', 'Rojo', 'Starlight', 'Midnight', 'Azul'],
  'iPhone 13 Pro Max': ['Sierra Blue', 'Oro', 'Grafito', 'Plata'],
  'iPhone 13 Pro': ['Sierra Blue', 'Oro', 'Grafito', 'Plata'],
  'iPhone 13': ['Rosa', 'Azul', 'Medianoche', 'Starlight', 'Rojo'],
  'iPhone 13 mini': ['Rosa', 'Azul', 'Medianoche', 'Starlight', 'Rojo'],
  'iPhone 12 Pro Max': ['Pacific Blue', 'Oro', 'Grafito', 'Plata'],
  'iPhone 12 Pro': ['Pacific Blue', 'Oro', 'Grafito', 'Plata'],
  'iPhone 12': ['Morado', 'Azul', 'Verde', 'Rojo', 'Blanco', 'Negro'],
  'iPhone 12 mini': ['Morado', 'Azul', 'Verde', 'Rojo', 'Blanco', 'Negro'],
  'iPhone 11 Pro Max': ['Midnight Green', 'Oro', 'Grafito', 'Plata'],
  'iPhone 11 Pro': ['Midnight Green', 'Oro', 'Grafito', 'Plata'],
  'iPhone 11': ['Morado', 'Amarillo', 'Verde', 'Rojo', 'Blanco', 'Negro'],
  'iPhone XS Max': ['Oro', 'Plata', 'Gris Espacial'],
  'iPhone XS': ['Oro', 'Plata', 'Gris Espacial'],
  'iPhone XR': ['Rojo', 'Amarillo', 'Blanco', 'Coral', 'Negro', 'Azul'],
};

// Grados de condición con descuentos y salud de batería
const GRADES = {
  'A': { 
    name: 'Grado A - Excelente',
    discount: 0,
    description: 'Excelente estado cosmético, sin rayones visibles. Completamente funcional.',
    batteryHealth: 90,
    stock: { min: 3, max: 8 }
  },
  'B': { 
    name: 'Grado B - Muy Bueno',
    discount: 0.10,
    description: 'Muy buen estado con ligeros signos de uso. Completamente funcional.',
    batteryHealth: 85,
    stock: { min: 5, max: 12 }
  },
  'C': { 
    name: 'Grado C - Bueno',
    discount: 0.20,
    description: 'Buen estado con signos visibles de uso. Completamente funcional.',
    batteryHealth: 80,
    stock: { min: 2, max: 6 }
  },
};

// Precio de batería nueva
const NEW_BATTERY_PRICE = 89.99;

function getRandomStock(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function calculatePrice(basePrice, storageMultiplier, gradeDiscount) {
  const price = basePrice * storageMultiplier * (1 - gradeDiscount);
  return parseFloat(price.toFixed(2));
}

function getImageForModel(modelKey, color) {
  // Usar imágenes genéricas según el modelo
  const imageBase = 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&h=400&fit=crop&auto=format';
  return [imageBase, `${imageBase}&flip=h`];
}

async function clearProducts() {
  console.log('🗑️  Eliminando productos existentes...');
  await pool.query('DELETE FROM products WHERE is_platform_owned = true');
  console.log('✅ Productos eliminados\n');
}

async function seedProducts() {
  try {
    console.log('🌱 Iniciando creación de productos completos...\n');
    
    await clearProducts();
    
    let totalCreated = 0;
    
    for (const [modelName, modelData] of Object.entries(MODELS)) {
      console.log(`\n📱 Procesando ${modelName}...`);
      const colors = COLORS[modelName] || ['Negro', 'Blanco'];
      
      for (const [storage, storageData] of Object.entries(STORAGE_OPTIONS)) {
        // Verificar si este almacenamiento está disponible para este modelo
        if (storageData.available !== 'all' && !storageData.available.includes(modelName)) {
          continue;
        }
        
        for (const color of colors) {
          for (const [gradeKey, gradeData] of Object.entries(GRADES)) {
            const price = calculatePrice(
              modelData.basePrice,
              storageData.multiplier,
              gradeData.discount
            );
            
            const originalPrice = calculatePrice(
              modelData.basePrice,
              storageData.multiplier,
              0 // Sin descuento para precio original
            );
            
            const stock = getRandomStock(gradeData.stock.min, gradeData.stock.max);
            const images = getImageForModel(modelData.model, color);
            
            const description = `${modelName} reacondicionado de ${storage} en ${color}. ${gradeData.description} Batería al ${gradeData.batteryHealth}%. Garantía de 12 meses incluida. Opción de batería nueva disponible por €${NEW_BATTERY_PRICE} adicionales.`;
            
            // Crear el producto
            await pool.query(`
              INSERT INTO products (
                name, model, storage, color, condition, battery_health,
                price, price_eur, price_mxn, original_price, original_price_eur,
                stock_quantity, low_stock_threshold, images, description,
                category, is_platform_owned, is_active, specs
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
              )
            `, [
              modelName,
              modelData.model,
              storage,
              color,
              gradeKey,
              gradeData.batteryHealth,
              price.toString(), // price (legacy)
              price.toString(), // price_eur
              (price * 20).toFixed(2), // price_mxn (aproximado)
              originalPrice.toString(), // original_price (legacy)
              originalPrice.toString(), // original_price_eur
              stock,
              5, // low_stock_threshold
              images,
              description,
              modelData.category,
              true, // is_platform_owned
              true, // is_active
              JSON.stringify({
                newBatteryOption: {
                  available: true,
                  price: NEW_BATTERY_PRICE,
                  description: 'Batería nueva 100% de salud instalada por técnicos certificados'
                },
                grade: {
                  key: gradeKey,
                  name: gradeData.name,
                  description: gradeData.description
                }
              })
            ]);
            
            totalCreated++;
            console.log(`  ✓ ${storage} ${color} - Grado ${gradeKey} - €${price} (Stock: ${stock})`);
          }
        }
      }
    }
    
    console.log(`\n🎉 ¡Completado! Se crearon ${totalCreated} productos`);
    console.log(`\n📊 Resumen:`);
    console.log(`   - Modelos: ${Object.keys(MODELS).length}`);
    console.log(`   - Grados: A, B, C`);
    console.log(`   - Opción batería nueva: €${NEW_BATTERY_PRICE}`);
    console.log(`   - Total productos: ${totalCreated}\n`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

seedProducts();
