# Credenciales de Administrador - RefurbSwap

## 🔐 Estado Actual

**IMPORTANTE:** Actualmente **NO HAY** un usuario administrador predefinido en el sistema.

## 📝 Cómo Crear un Usuario Administrador

### Opción 1: Modificar el Código para Crear Admin Automáticamente

Puedes agregar un usuario admin en el archivo `server/storage.ts` en la función `seedData()` de la clase `MemStorage`:

```typescript
// En server/storage.ts, línea ~2540
async createUser(user: InsertUser): Promise<User> {
  const id = randomUUID();
  const newUser: User = {
    ...user,
    id,
    isAdmin: user.isAdmin ?? false,
    createdAt: new Date(),
    phone: user.phone ?? null,
    role: user.role ?? "customer",
    isVendorVerified: user.isVendorVerified ?? false,
  };
  return newUser;
}
```

### Opción 2: Crear Admin mediante Registro + Modificación Manual

1. **Regístrate normalmente en la aplicación:**
   - Ve a `/auth`
   - Crea una cuenta con:
     - Email: `admin@refurbswap.com`
     - Contraseña: `Admin123!` (o la que prefieras)
     - Nombre: `Admin`
     - Apellido: `RefurbSwap`

2. **Modifica la base de datos:**
   ```sql
   UPDATE users 
   SET "isAdmin" = true 
   WHERE email = 'admin@refurbswap.com';
   ```

### Opción 3: Agregar Seed de Admin Automático

Agrega este código en `server/storage.ts` en el método `seedData()` (después de la línea 1623):

```typescript
private async seedData() {
  // Crear usuario administrador por defecto
  const adminUser = {
    email: "admin@refurbswap.com",
    passwordHash: await hashPassword("Admin123!"), // Necesitas importar hashPassword
    firstName: "Admin",
    lastName: "RefurbSwap",
    phone: "+34608671219",
    isAdmin: true,
    role: "admin" as const
  };
  
  // Verificar si ya existe
  const existingAdmin = await this.getUserByEmail(adminUser.email);
  if (!existingAdmin) {
    await this.createUser(adminUser);
    console.log('✅ Usuario administrador creado');
  }
  
  // ... resto del código de seed
```

## 🎯 Credenciales Sugeridas

Una vez implementes una de las opciones anteriores, usa estas credenciales:

### Admin Principal
- **Email:** `admin@refurbswap.com`
- **Contraseña:** `Admin123!` (cámbiala después del primer login)
- **Permisos:** Acceso completo al dashboard admin

### Admin España
- **Email:** `admin.es@refurbswap.com`
- **Contraseña:** `EspanaAdmin2025`
- **Teléfono:** +34 608 671 219

### Admin México
- **Email:** `admin.mx@refurbswap.com`
- **Contraseña:** `MexicoAdmin2025`
- **Teléfono:** +52 5659 106090

## 🛠️ Implementación Recomendada

### 1. Crear archivo `server/seed-admin.ts`:

```typescript
import { storage } from "./storage";
import { hashPassword } from "./auth";

export async function createAdminUser() {
  const adminEmail = "admin@refurbswap.com";
  
  // Verificar si ya existe
  const existingAdmin = await storage.getUserByEmail(adminEmail);
  if (existingAdmin) {
    console.log('⚠️  Usuario administrador ya existe');
    return existingAdmin;
  }
  
  // Crear admin
  const adminUser = await storage.createUser({
    email: adminEmail,
    passwordHash: await hashPassword("Admin123!"),
    firstName: "Admin",
    lastName: "RefurbSwap",
    phone: "+34608671219",
    isAdmin: true,
    role: "admin"
  });
  
  console.log('✅ Usuario administrador creado:', adminEmail);
  return adminUser;
}
```

### 2. Llamar la función en `server/index.ts`:

```typescript
import { createAdminUser } from "./seed-admin";

(async () => {
  // Crear usuario admin
  await createAdminUser();
  
  // ... resto del código
})();
```

## 📱 Acceso al Panel de Admin

Una vez creado el usuario administrador:

1. Ve a `/auth`
2. Inicia sesión con las credenciales de admin
3. Navega a `/admin`
4. Tendrás acceso completo a:
   - Dashboard de estadísticas
   - Gestión de productos
   - Gestión de órdenes
   - Gestión de usuarios
   - Trade-ins
   - Solicitudes empresariales
   - Notificaciones

## 🔒 Seguridad

### Recomendaciones:
1. **Cambia la contraseña por defecto** inmediatamente después del primer login
2. **No compartas** las credenciales de admin
3. **Usa contraseñas fuertes** (mínimo 12 caracteres, mezcla de mayúsculas, minúsculas, números y símbolos)
4. **Habilita 2FA** si implementas autenticación de dos factores
5. **Registra** todos los accesos al panel de admin
6. **Limita** los intentos de login fallidos

### Contraseña Fuerte Recomendada:
```
RefurbSwap@Admin2025!Secure
```

## 📊 Permisos de Admin

Los usuarios con `isAdmin: true` tienen acceso a:

- ✅ Ver todas las órdenes
- ✅ Actualizar estado de órdenes
- ✅ Gestionar productos (crear, editar, eliminar)
- ✅ Ver estadísticas y analytics
- ✅ Gestionar usuarios
- ✅ Aprobar/rechazar trade-ins
- ✅ Gestionar solicitudes empresariales
- ✅ Enviar notificaciones broadcast
- ✅ Acceder a reportes financieros
- ✅ Configurar precios y descuentos

## 🚨 Estado del Sistema

**Actual:** Sistema usa **MemStorage** (almacenamiento en memoria)
- Los datos se pierden al reiniciar el servidor
- Los usuarios creados no persisten
- **Solución:** Implementar base de datos PostgreSQL o crear admin en cada inicio

**Recomendación:** Implementa la Opción 3 (Seed automático) para que el admin se cree automáticamente cada vez que inicie el servidor.

---

**Última actualización:** 19 de octubre de 2025  
**Contacto técnico:** contacto@refurbswap.com
