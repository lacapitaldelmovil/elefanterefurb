# Usuario Administrador Creado - 19 de Octubre 2025

## ✅ Usuario Administrador

Se ha creado exitosamente el usuario administrador en la base de datos:

### 🔐 Credenciales
- **Email:** `admin@lacapital.es`
- **Contraseña:** `Admin123!`
- **Rol:** admin
- **Permisos:** is_admin = true

### 📝 Acceso al Panel de Administración

1. **Cerrar sesión actual** (si estás logueado)
   - Ve a tu perfil y cierra sesión
   - O borra las cookies del navegador

2. **Iniciar sesión**
   - Ve a `/auth` o haz click en "Iniciar Sesión"
   - Usa las credenciales de arriba

3. **Acceder al panel admin**
   - Una vez logueado, ve a `/admin`
   - O usa el menú de navegación si aparece la opción Admin

## 🐛 Problema de Sesión "Failed to deserialize user"

Este error ocurre cuando hay una incompatibilidad entre los datos de la sesión y el esquema de usuario actual.

### Soluciones:

#### Opción 1: Limpiar Sesiones (Recomendado)
```sql
-- Limpia todas las sesiones activas
DELETE FROM sessions;
```

#### Opción 2: Limpiar Cookies del Navegador
1. Abre las herramientas de desarrollador (F12)
2. Ve a la pestaña "Application" o "Aplicación"
3. En la sección "Cookies", elimina todas las cookies del dominio
4. Recarga la página

#### Opción 3: Usar Modo Incógnito
- Abre una ventana de incógnito
- Accede a la aplicación
- Inicia sesión con las credenciales del admin

### Ejecutar limpieza de sesiones:
```bash
psql $DATABASE_URL -c "DELETE FROM sessions;"
```

## 📋 Otros Usuarios Admin Existentes

Usuarios con permisos de administrador en el sistema:

1. **admin-4TmI4S@elefante.com**
   - Nombre: Admin Test
   - Creado: 2025-10-05

2. **pablo@elefanterefurb.com**
   - Nombre: Pablo Admin
   - Creado: 2025-10-05

3. **admin@lacapital.es** ⭐ (NUEVO)
   - Nombre: Admin La Capital
   - Creado: 2025-10-19

## 🔧 Script para Crear Más Admins

Si necesitas crear más usuarios administradores en el futuro:

```sql
-- Crear nuevo admin
INSERT INTO users (email, password_hash, first_name, last_name, is_admin, role)
VALUES (
  'nuevo_admin@example.com',
  -- Hash de contraseña generado con bcrypt
  '$2a$10$hashedpassword',
  'Nombre',
  'Apellido',
  true,
  'admin'
)
ON CONFLICT (email) DO UPDATE SET is_admin = true, role = 'admin';

-- O actualizar usuario existente a admin
UPDATE users
SET is_admin = true, role = 'admin'
WHERE email = 'usuario@example.com';
```

## 🛡️ Seguridad

### ⚠️ IMPORTANTE:

1. **Cambiar la contraseña temporal**
   - Inicia sesión con `Admin123!`
   - Ve a tu perfil
   - Cambia la contraseña a algo más seguro

2. **No compartir credenciales**
   - Estas credenciales son solo para uso administrativo
   - Mantén la contraseña segura

3. **Usar contraseñas fuertes**
   - Mínimo 12 caracteres
   - Combinar mayúsculas, minúsculas, números y símbolos
   - No usar información personal

## 📊 Verificar Permisos

Para verificar los permisos de un usuario:

```sql
SELECT email, first_name, last_name, is_admin, role
FROM users
WHERE email = 'admin@lacapital.es';
```

## 🚀 Próximos Pasos

1. ✅ Cerrar sesión actual / Limpiar cookies
2. ✅ Iniciar sesión con `admin@lacapital.es`
3. ✅ Acceder a `/admin`
4. ⚠️ Cambiar la contraseña temporal
5. ✅ Configurar el panel de administración según necesites

## 📞 Solución de Problemas

### Si no puedes iniciar sesión:
1. Verifica que el email esté correcto (sin espacios)
2. La contraseña es case-sensitive: `Admin123!`
3. Intenta en modo incógnito
4. Limpia las cookies del navegador

### Si el error de sesión persiste:
```bash
# Limpia todas las sesiones
psql $DATABASE_URL -c "DELETE FROM sessions;"

# Reinicia el servidor
# Ctrl+C y vuelve a ejecutar npm run dev
```

### Si no ves el menú de Admin:
- Verifica que `is_admin` sea `true` en la base de datos
- Cierra sesión y vuelve a iniciar
- El componente de navegación debe detectar `user.isAdmin`
