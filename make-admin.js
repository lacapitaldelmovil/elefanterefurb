#!/usr/bin/env node
/**
 * Script para hacer admin a un usuario
 * Uso: node make-admin.js <email>
 */

const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const { eq } = require('drizzle-orm');
const { users } = require('./db/schema');

async function makeAdmin(email) {
  if (!email) {
    console.error('❌ Error: Debes proporcionar un email');
    console.log('Uso: node make-admin.js <email>');
    process.exit(1);
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('❌ Error: DATABASE_URL no está definida');
    process.exit(1);
  }

  const client = postgres(connectionString);
  const db = drizzle(client);

  try {
    console.log(`🔍 Buscando usuario: ${email}`);
    
    // Buscar el usuario
    const [user] = await db.select().from(users).where(eq(users.email, email));
    
    if (!user) {
      console.error(`❌ No se encontró ningún usuario con el email: ${email}`);
      await client.end();
      process.exit(1);
    }

    console.log(`✅ Usuario encontrado: ${user.firstName} ${user.lastName}`);
    
    if (user.isAdmin) {
      console.log('ℹ️  Este usuario ya es administrador');
    } else {
      // Actualizar a admin
      await db.update(users)
        .set({ isAdmin: true })
        .where(eq(users.email, email));
      
      console.log('✅ Usuario actualizado a administrador exitosamente!');
    }

    await client.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await client.end();
    process.exit(1);
  }
}

// Obtener email de los argumentos
const email = process.argv[2];
makeAdmin(email);
