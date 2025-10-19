#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Modelos faltantes con precios base
const ADDITIONAL_MODELS = {
  'iPhone X': { model: 'iphone-x', basePrice: 280, category: 'budget' },
  'iPhone 8 Plus': { model: 'iphone-8-plus', basePrice: 240, category: 'budget' },
  'iPhone 8': { model: 'iphone-8', basePrice: 200, category: 'budget' },
};

// Configuraciones de almacenamiento
const STORAGE_OPTIONS = {
  '64GB': { multiplier: 1.0 },
  '256GB': { multiplier: 1.2 },
};

// Colores disponibles por modelo
const COLORS = {
  'iPhone X': ['Plata', 'Gris Espacial'],
  'iPhone 8 Plus': ['Oro', 'Plata', 'Gris Espacial', 'Rojo'],
  'iPhone 8': ['Oro', 'Plata', 'Gris Espacial', 'Rojo'],
};

// Grados de condición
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

const NEW_BATTERY_PRICE = 89.99;

function getRandomStock(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function calculatePrice(basePrice, storageMultiplier, gradeDiscount) {
  const price = basePrice * storageMultiplier * (1 - gradeDiscount);
  return parseFloat(price.toFixed(2));
}

function getImageForModel(modelKey) {
  const imageBase = 'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop&auto=format';
  return [imageBase, `${imageBase}&flip=h`];
}

async function addAdditionalProducts() {
  try {
    console.log('🌱 Agregando iPhone 8, 8 Plus y X al catálogo...\n');
    
    let totalCreated = 0;
    
    for (const [modelName, modelData] of Object.entries(ADDITIONAL_MODELS)) {
      console.log(`\n📱 Procesando ${modelName}...`);
      const colors = COLORS[modelName];
      
      for (const [storage, storageData] of Object.entries(STORAGE_OPTIONS)) {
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
              0
            );
            
            const stock = getRandomStock(gradeData.stock.min, gradeData.stock.max);
            const images = getImageForModel(modelData.model);
            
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
              price.toString(),
              price.toString(),
              (price * 20).toFixed(2),
              originalPrice.toString(),
              originalPrice.toString(),
              stock,
              5,
              images,
              description,
              modelData.category,
              true,
              true,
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
    
    console.log(`\n🎉 ¡Completado! Se agregaron ${totalCreated} productos adicionales`);
    console.log(`\n📊 Modelos agregados:`);
    console.log(`   - iPhone X`);
    console.log(`   - iPhone 8 Plus`);
    console.log(`   - iPhone 8`);
    console.log(`   - Total productos nuevos: ${totalCreated}\n`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

addAdditionalProducts();
