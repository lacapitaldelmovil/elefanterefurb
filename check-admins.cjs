#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkAdmins() {
  try {
    console.log('🔍 Buscando usuarios administradores...\n');
    
    const result = await pool.query(`
      SELECT email, first_name, last_name, is_admin, role, created_at 
      FROM users 
      WHERE is_admin = true
    `);
    
    if (result.rows.length === 0) {
      console.log('❌ No hay usuarios administradores en la base de datos\n');
      console.log('📝 Para crear un usuario admin:');
      console.log('   1. Regístrate en la aplicación (/auth)');
      console.log('   2. Ejecuta: node create-admin.cjs <tu-email>\n');
    } else {
      console.log(`✅ Encontrados ${result.rows.length} administrador(es):\n`);
      result.rows.forEach((user, index) => {
        console.log(`${index + 1}. Email: ${user.email}`);
        console.log(`   Nombre: ${user.first_name} ${user.last_name}`);
        console.log(`   Rol: ${user.role}`);
        console.log(`   Creado: ${user.created_at}\n`);
      });
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkAdmins();
