const { drizzle } = require("drizzle-orm/node-postgres");
const { Pool } = require("pg");
const { sql } = require("drizzle-orm");

const connectionString = process.env.DATABASE_URL;

async function migrate() {
  const pool = new Pool({ connectionString });
  const db = drizzle(pool);

  console.log("🔄 Starting trade-in fields migration...");

  try {
    // Add new columns to trade_ins table
    await db.execute(sql`
      ALTER TABLE trade_ins 
      ADD COLUMN IF NOT EXISTS approved_value DECIMAL(10, 2),
      ADD COLUMN IF NOT EXISTS admin_notes TEXT,
      ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
      ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100),
      ADD COLUMN IF NOT EXISTS battery_health TEXT,
      ADD COLUMN IF NOT EXISTS screen_condition TEXT,
      ADD COLUMN IF NOT EXISTS has_original_box BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_charger BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_cable BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS has_earphones BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS imei VARCHAR(15),
      ADD COLUMN IF NOT EXISTS additional_notes TEXT,
      ADD COLUMN IF NOT EXISTS device_delivered_at TIMESTAMP,
      ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP
    `);

    console.log("✅ Trade-in fields added successfully!");

    // Update status enum to include new statuses
    console.log("🔄 Updating status values...");
    
    // Note: The status column is TEXT, so we just need to ensure we can use new values
    // No ALTER TYPE needed since it's not an ENUM
    
    console.log("✅ Migration completed successfully!");

  } catch (error) {
    console.error("❌ Migration failed:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrate()
  .then(() => {
    console.log("✅ All done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });
