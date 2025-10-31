const { drizzle } = require("drizzle-orm/node-postgres");
const { Pool } = require("pg");
const { sql } = require("drizzle-orm");

async function addFinancingFields() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  const db = drizzle(pool);

  try {
    console.log("🔧 Adding financing fields to products table...");

    // Add financing fields
    await db.execute(sql`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS financing_enabled BOOLEAN DEFAULT true NOT NULL,
      ADD COLUMN IF NOT EXISTS financing_months INTEGER DEFAULT 6,
      ADD COLUMN IF NOT EXISTS financing_interest_rate DECIMAL(5,2) DEFAULT 9.00,
      ADD COLUMN IF NOT EXISTS min_financing_amount DECIMAL(10,2) DEFAULT 100.00;
    `);

    console.log("✅ Financing fields added successfully!");

    // Update existing products to have financing enabled
    await db.execute(sql`
      UPDATE products
      SET 
        financing_enabled = true,
        financing_months = 6,
        financing_interest_rate = 9.00,
        min_financing_amount = 100.00
      WHERE financing_enabled IS NULL;
    `);

    console.log("✅ Updated existing products with default financing values");

  } catch (error) {
    console.error("❌ Error adding financing fields:", error);
    throw error;
  } finally {
    await pool.end();
  }
}

addFinancingFields()
  .then(() => {
    console.log("✨ Migration completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to run migration:", error);
    process.exit(1);
  });
