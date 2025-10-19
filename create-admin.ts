#!/usr/bin/env tsx
/**
 * Script para crear un usuario administrador
 * Uso: npx tsx create-admin.ts
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { users } from './shared/schema';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';

async function createAdmin() {
  const email = 'admin@lacapital.es';
  const password = 'Admin123!'; // Contraseña temporal - CAMBIAR DESPUÉS
  
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('❌ Error: DATABASE_URL no está definida');
    process.exit(1);
  }

  const client = postgres(connectionString);
  const db = drizzle(client);

  try {
    console.log(`🔍 Creando usuario administrador: ${email}`);
    
    // Hash de la contraseña
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Crear el usuario
    const [newUser] = await db.insert(users).values({
      email,
      passwordHash,
      firstName: 'Admin',
      lastName: 'La Capital',
      isAdmin: true,
      role: 'admin'
    }).returning();

    console.log('✅ Usuario administrador creado exitosamente!');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Contraseña: ${password}`);
    console.log('⚠️  IMPORTANTE: Cambia esta contraseña después de iniciar sesión');

    await client.end();
  } catch (error: any) {
    if (error.code === '23505') {
      console.log('ℹ️  El usuario ya existe. Actualizando permisos...');
      
      // Si ya existe, solo actualizar a admin
      await db.update(users)
        .set({ isAdmin: true, role: 'admin' })
        .where(eq(users.email, email));
      
      console.log('✅ Usuario actualizado a administrador');
    } else {
      console.error('❌ Error:', error.message);
    }
    await client.end();
  }
}

createAdmin();
