#!/usr/bin/env node
const { Pool, neonConfig } = require("@neondatabase/serverless");
const { scrypt, randomBytes } = require("crypto");
const { promisify } = require("util");
const ws = require("ws");

neonConfig.webSocketConstructor = ws;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function createAdmin() {
  try {
    const email = "admin@refurbswap.com";
    const password = "Admin123!";
    
    console.log('🔍 Verificando si el usuario ya existe...\n');
    
    // Verificar si ya existe
    const checkResult = await pool.query(
      'SELECT email, first_name, last_name, is_admin FROM users WHERE email = $1',
      [email]
    );
    
    if (checkResult.rows.length > 0) {
      const user = checkResult.rows[0];
      console.log('ℹ️  El usuario ya existe:');
      console.log(`   Email: ${user.email}`);
      console.log(`   Nombre: ${user.first_name} ${user.last_name}`);
      console.log(`   Es Admin: ${user.is_admin ? 'Sí ✅' : 'No ❌'}\n`);
      
      if (!user.is_admin) {
        console.log('🔧 Actualizando a administrador...');
        await pool.query(
          'UPDATE users SET is_admin = true, role = $1 WHERE email = $2',
          ['admin', email]
        );
        console.log('✅ Usuario actualizado a administrador!\n');
      }
      
      console.log('📝 Credenciales de acceso:');
      console.log(`   Email: ${email}`);
      console.log(`   Contraseña: ${password}\n`);
      console.log('🌐 Accede al panel admin en: http://localhost:5000/admin\n');
      return;
    }
    
    console.log('➕ Creando nuevo usuario administrador...\n');
    
    const passwordHash = await hashPassword(password);
    
    const result = await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, phone, is_admin, role, is_vendor_verified)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, email, first_name, last_name, is_admin
    `, [
      email,
      passwordHash,
      'Admin',
      'RefurbSwap',
      '+34608671219',
      true,
      'admin',
      false
    ]);
    
    const user = result.rows[0];
    console.log('✅ Usuario administrador creado exitosamente!\n');
    console.log('👤 Detalles del usuario:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Nombre: ${user.first_name} ${user.last_name}`);
    console.log(`   Admin: ${user.is_admin ? 'Sí ✅' : 'No ❌'}\n`);
    
    console.log('📝 Credenciales de acceso:');
    console.log(`   Email: ${email}`);
    console.log(`   Contraseña: ${password}\n`);
    
    console.log('🌐 Accede al panel admin en: http://localhost:5000/admin\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

createAdmin();
