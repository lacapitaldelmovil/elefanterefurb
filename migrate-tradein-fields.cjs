const { Client } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('❌ DATABASE_URL environment variable is not set');
  process.exit(1);
}

async function migrate() {
  const client = new Client({ connectionString });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Add new columns to trade_ins table
    console.log('📝 Adding new columns to trade_ins table...');
    
    const alterTableSQL = `
      -- Add approved value column
      ALTER TABLE trade_ins 
      ADD COLUMN IF NOT EXISTS approved_value DECIMAL(10, 2);
      
      -- Add admin and tracking columns
      ALTER TABLE trade_ins 
      ADD COLUMN IF NOT EXISTS admin_notes TEXT,
      ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
      ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100);
      
      -- Add enhanced device information columns
      ALTER TABLE trade_ins 
      ADD COLUMN IF NOT EXISTS battery_health TEXT,
      ADD COLUMN IF NOT EXISTS screen_condition TEXT,
      ADD COLUMN IF NOT EXISTS has_original_box BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_charger BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_cable BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_earphones BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS imei VARCHAR(15),
      ADD COLUMN IF NOT EXISTS additional_notes TEXT;
      
      -- Add timestamp columns
      ALTER TABLE trade_ins 
      ADD COLUMN IF NOT EXISTS device_delivered_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP;
    `;

    await client.query(alterTableSQL);
    console.log('✅ New columns added successfully');

    // Update existing records to set default values
    console.log('📝 Setting default values for existing records...');
    
    const updateDefaults = `
      UPDATE trade_ins 
      SET 
        has_original_box = FALSE,
        has_charger = FALSE,
        has_cable = FALSE,
        has_earphones = FALSE
      WHERE 
        has_original_box IS NULL OR
        has_charger IS NULL OR
        has_cable IS NULL OR
        has_earphones IS NULL;
    `;

    await client.query(updateDefaults);
    console.log('✅ Default values set');

    console.log('\n🎉 Migration completed successfully!');
    console.log('\n📊 New columns added:');
    console.log('   - approved_value (DECIMAL)');
    console.log('   - admin_notes (TEXT)');
    console.log('   - rejection_reason (TEXT)');
    console.log('   - tracking_number (VARCHAR)');
    console.log('   - battery_health (TEXT)');
    console.log('   - screen_condition (TEXT)');
    console.log('   - has_original_box (BOOLEAN)');
    console.log('   - has_charger (BOOLEAN)');
    console.log('   - has_cable (BOOLEAN)');
    console.log('   - has_earphones (BOOLEAN)');
    console.log('   - imei (VARCHAR)');
    console.log('   - additional_notes (TEXT)');
    console.log('   - device_delivered_at (TIMESTAMP)');
    console.log('   - completed_at (TIMESTAMP)');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
    console.log('\n✅ Database connection closed');
  }
}

migrate();
