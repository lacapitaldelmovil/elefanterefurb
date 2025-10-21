const { Pool } = require('pg');

async function migrateTradeinPricingConfig() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/refurbswap',
  });

  try {
    console.log('🚀 Iniciando migración: Tabla de configuración de precios Trade-In...\n');

    // Crear tabla de configuración de precios
    console.log('📊 Creando tabla trade_in_pricing_config...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trade_in_pricing_config (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        device_model VARCHAR(100) NOT NULL UNIQUE,
        base_price_eur DECIMAL(10, 2) NOT NULL DEFAULT 0,
        base_price_mxn DECIMAL(10, 2) NOT NULL DEFAULT 0,
        
        -- Multiplicadores por condición (porcentaje del precio base)
        condition_excellent_multiplier DECIMAL(5, 2) DEFAULT 1.00,
        condition_good_multiplier DECIMAL(5, 2) DEFAULT 0.80,
        condition_acceptable_multiplier DECIMAL(5, 2) DEFAULT 0.60,
        
        -- Multiplicadores por almacenamiento
        storage_64gb_multiplier DECIMAL(5, 2) DEFAULT 0.85,
        storage_128gb_multiplier DECIMAL(5, 2) DEFAULT 1.00,
        storage_256gb_multiplier DECIMAL(5, 2) DEFAULT 1.15,
        storage_512gb_multiplier DECIMAL(5, 2) DEFAULT 1.30,
        storage_1tb_multiplier DECIMAL(5, 2) DEFAULT 1.45,
        
        -- Penalizaciones por defectos (resta del precio final)
        battery_poor_penalty DECIMAL(10, 2) DEFAULT 50.00,
        battery_fair_penalty DECIMAL(10, 2) DEFAULT 30.00,
        battery_good_penalty DECIMAL(10, 2) DEFAULT 15.00,
        
        screen_scratched_penalty DECIMAL(10, 2) DEFAULT 40.00,
        screen_cracked_penalty DECIMAL(10, 2) DEFAULT 80.00,
        
        body_scratched_penalty DECIMAL(10, 2) DEFAULT 20.00,
        body_dented_penalty DECIMAL(10, 2) DEFAULT 35.00,
        
        camera_defect_penalty DECIMAL(10, 2) DEFAULT 60.00,
        button_defect_penalty DECIMAL(10, 2) DEFAULT 30.00,
        speaker_defect_penalty DECIMAL(10, 2) DEFAULT 25.00,
        microphone_defect_penalty DECIMAL(10, 2) DEFAULT 25.00,
        faceid_defect_penalty DECIMAL(10, 2) DEFAULT 70.00,
        touchid_defect_penalty DECIMAL(10, 2) DEFAULT 40.00,
        charging_port_defect_penalty DECIMAL(10, 2) DEFAULT 35.00,
        wifi_defect_penalty DECIMAL(10, 2) DEFAULT 30.00,
        bluetooth_defect_penalty DECIMAL(10, 2) DEFAULT 20.00,
        
        -- Bonificaciones
        has_box_bonus DECIMAL(10, 2) DEFAULT 20.00,
        has_charger_bonus DECIMAL(10, 2) DEFAULT 15.00,
        has_cable_bonus DECIMAL(10, 2) DEFAULT 10.00,
        has_earphones_bonus DECIMAL(10, 2) DEFAULT 25.00,
        
        -- Meta información
        is_active BOOLEAN DEFAULT true,
        display_name VARCHAR(200),
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Tabla trade_in_pricing_config creada\n');

    // Insertar configuraciones de precios iniciales para modelos iPhone
    console.log('💰 Insertando configuración de precios inicial...\n');
    
    const pricingConfigs = [
      // iPhone 15 Series
      { model: 'iphone-15-pro-max', name: 'iPhone 15 Pro Max', baseEur: 900, baseMxn: 18000 },
      { model: 'iphone-15-pro', name: 'iPhone 15 Pro', baseEur: 800, baseMxn: 16000 },
      { model: 'iphone-15-plus', name: 'iPhone 15 Plus', baseEur: 700, baseMxn: 14000 },
      { model: 'iphone-15', name: 'iPhone 15', baseEur: 650, baseMxn: 13000 },
      
      // iPhone 14 Series
      { model: 'iphone-14-pro-max', name: 'iPhone 14 Pro Max', baseEur: 750, baseMxn: 15000 },
      { model: 'iphone-14-pro', name: 'iPhone 14 Pro', baseEur: 650, baseMxn: 13000 },
      { model: 'iphone-14-plus', name: 'iPhone 14 Plus', baseEur: 550, baseMxn: 11000 },
      { model: 'iphone-14', name: 'iPhone 14', baseEur: 500, baseMxn: 10000 },
      
      // iPhone 13 Series
      { model: 'iphone-13-pro-max', name: 'iPhone 13 Pro Max', baseEur: 600, baseMxn: 12000 },
      { model: 'iphone-13-pro', name: 'iPhone 13 Pro', baseEur: 520, baseMxn: 10400 },
      { model: 'iphone-13-mini', name: 'iPhone 13 Mini', baseEur: 380, baseMxn: 7600 },
      { model: 'iphone-13', name: 'iPhone 13', baseEur: 450, baseMxn: 9000 },
      
      // iPhone 12 Series
      { model: 'iphone-12-pro-max', name: 'iPhone 12 Pro Max', baseEur: 500, baseMxn: 10000 },
      { model: 'iphone-12-pro', name: 'iPhone 12 Pro', baseEur: 420, baseMxn: 8400 },
      { model: 'iphone-12-mini', name: 'iPhone 12 Mini', baseEur: 300, baseMxn: 6000 },
      { model: 'iphone-12', name: 'iPhone 12', baseEur: 380, baseMxn: 7600 },
      
      // iPhone 11 Series
      { model: 'iphone-11-pro-max', name: 'iPhone 11 Pro Max', baseEur: 400, baseMxn: 8000 },
      { model: 'iphone-11-pro', name: 'iPhone 11 Pro', baseEur: 350, baseMxn: 7000 },
      { model: 'iphone-11', name: 'iPhone 11', baseEur: 280, baseMxn: 5600 },
      
      // iPhone X Series
      { model: 'iphone-xs-max', name: 'iPhone XS Max', baseEur: 320, baseMxn: 6400 },
      { model: 'iphone-xs', name: 'iPhone XS', baseEur: 280, baseMxn: 5600 },
      { model: 'iphone-xr', name: 'iPhone XR', baseEur: 240, baseMxn: 4800 },
      { model: 'iphone-x', name: 'iPhone X', baseEur: 260, baseMxn: 5200 },
      
      // iPhone SE
      { model: 'iphone-se-2022', name: 'iPhone SE (2022)', baseEur: 220, baseMxn: 4400 },
      { model: 'iphone-se-2020', name: 'iPhone SE (2020)', baseEur: 180, baseMxn: 3600 },
      
      // iPhone 8 Series
      { model: 'iphone-8-plus', name: 'iPhone 8 Plus', baseEur: 180, baseMxn: 3600 },
      { model: 'iphone-8', name: 'iPhone 8', baseEur: 150, baseMxn: 3000 },
    ];

    for (const config of pricingConfigs) {
      await pool.query(`
        INSERT INTO trade_in_pricing_config (
          device_model, display_name, base_price_eur, base_price_mxn
        ) VALUES ($1, $2, $3, $4)
        ON CONFLICT (device_model) DO UPDATE
        SET display_name = $2, base_price_eur = $3, base_price_mxn = $4
      `, [config.model, config.name, config.baseEur, config.baseMxn]);
      
      console.log(`  ✅ ${config.name}: €${config.baseEur} / $${config.baseMxn} MXN`);
    }

    console.log('\n✅ Configuración de precios insertada\n');

    // Crear índices
    console.log('📇 Creando índices...');
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_pricing_config_model 
      ON trade_in_pricing_config(device_model)
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_pricing_config_active 
      ON trade_in_pricing_config(is_active)
    `);
    console.log('✅ Índices creados\n');

    console.log('='.repeat(60));
    console.log('🎉 Migración completada exitosamente!');
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error durante la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateTradeinPricingConfig().catch(console.error);
