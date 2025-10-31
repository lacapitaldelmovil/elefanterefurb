const { neon } = require('@neondatabase/serverless');

async function fixIsFeaturedColumn() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('❌ DATABASE_URL no está configurada');
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  try {
    console.log('🔧 Verificando columna is_featured...');

    // Check if column exists
    const checkColumn = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'products' 
      AND column_name = 'is_featured'
    `;

    if (checkColumn.length > 0) {
      console.log('✅ La columna is_featured ya existe');
      return;
    }

    console.log('📝 Agregando columna is_featured a la tabla products...');

    // Add the column
    await sql`
      ALTER TABLE products 
      ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false
    `;

    console.log('✅ Columna is_featured agregada exitosamente');

    // Verify
    const verify = await sql`
      SELECT column_name, data_type, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'products' 
      AND column_name = 'is_featured'
    `;

    console.log('📊 Verificación:', verify);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixIsFeaturedColumn()
  .then(() => {
    console.log('🎉 Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
