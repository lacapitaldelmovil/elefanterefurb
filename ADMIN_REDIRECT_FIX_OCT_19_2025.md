# Corrección de Redirección Admin Después del Login - 19 de Octubre 2025

## 🐛 Problema

Cuando un usuario admin iniciaba sesión y luego intentaba acceder a `/admin`, era redirigido de vuelta a la página principal (`/`) en lugar de quedarse en el panel de administración.

## 🔍 Causa Raíz

El problema era un **conflicto de redirecciones**:

1. Usuario intenta acceder a `/admin` sin estar autenticado
2. `ProtectedRoute` detecta que no hay usuario y redirige a `/auth`
3. Usuario inicia sesión exitosamente en `/auth`
4. La página `/auth` detecta que ya hay usuario y **siempre redirigía a `/`** (home)
5. El usuario nunca llegaba a `/admin`

### Código Problemático:

```tsx
// En auth.tsx - ANTES
if (user) {
  return <Redirect to="/" />; // ❌ Siempre redirige a home
}
```

## ✅ Solución Implementada

Implementé un sistema de "recordar la ruta deseada" usando `sessionStorage`:

### 1. Guardar la Ruta en `ProtectedRoute`

Cuando un usuario no autenticado intenta acceder a una ruta protegida, guardamos esa ruta en `sessionStorage`:

```tsx
// En protected-route.tsx
useEffect(() => {
  if (!isLoading && !user) {
    console.log(`[ProtectedRoute] Redirecting to /auth - no authenticated user`);
    // Guardar la ruta a la que el usuario quería ir
    sessionStorage.setItem('redirectAfterLogin', location);
    setLocation("/auth");
  }
}, [isLoading, user, setLocation, location]);
```

### 2. Redirigir a la Ruta Guardada en Auth

Después del login exitoso, leemos la ruta guardada y redirigimos allí:

```tsx
// En auth.tsx
useEffect(() => {
  if (user) {
    const redirectPath = sessionStorage.getItem('redirectAfterLogin');
    if (redirectPath) {
      console.log('[AUTH] Redirecting to saved path:', redirectPath);
      sessionStorage.removeItem('redirectAfterLogin');
      setLocation(redirectPath);
    } else {
      console.log('[AUTH] Redirecting to home');
      setLocation('/');
    }
  }
}, [user, setLocation]);
```

## 🧪 Flujo de Usuario Corregido

### Escenario 1: Acceso directo a `/admin` sin autenticación

1. Usuario navega a `http://localhost:5000/admin`
2. `ProtectedRoute` detecta que no hay usuario
3. Se guarda `/admin` en `sessionStorage.redirectAfterLogin`
4. Usuario es redirigido a `/auth`
5. Usuario inicia sesión (por ejemplo: `admin@refurbswap.com` / `Admin123!`)
6. La página `/auth` lee `/admin` de sessionStorage
7. ✅ Usuario es redirigido a `/admin` automáticamente

### Escenario 2: Login directo desde `/auth`

1. Usuario navega directamente a `http://localhost:5000/auth`
2. Usuario inicia sesión
3. No hay ruta guardada en sessionStorage
4. ✅ Usuario es redirigido a `/` (home) - comportamiento normal

### Escenario 3: Usuario ya autenticado accede a `/admin`

1. Usuario ya está logueado
2. Usuario navega a `http://localhost:5000/admin`
3. `ProtectedRoute` detecta que hay usuario autenticado
4. ✅ Se muestra el panel de administración directamente

## 📝 Archivos Modificados

### 1. `client/src/lib/protected-route.tsx`

**Cambios:**
- Añadido uso de `location` de `useLocation()`
- Guardar la ruta actual en sessionStorage antes de redirigir a `/auth`

**Código relevante:**
```tsx
const [location, setLocation] = useLocation();

useEffect(() => {
  if (!isLoading && !user) {
    sessionStorage.setItem('redirectAfterLogin', location);
    setLocation("/auth");
  }
}, [isLoading, user, setLocation, location]);
```

### 2. `client/src/pages/auth.tsx`

**Cambios:**
- Importado `useLocation` de wouter
- Reemplazado `<Redirect>` con `useEffect` + `setLocation`
- Leer y aplicar la ruta guardada en sessionStorage
- Limpiar sessionStorage después de usarlo
- Retornar `null` en lugar de `<Redirect>` para evitar flash

**Código relevante:**
```tsx
const [, setLocation] = useLocation();

useEffect(() => {
  if (user) {
    const redirectPath = sessionStorage.getItem('redirectAfterLogin');
    if (redirectPath) {
      sessionStorage.removeItem('redirectAfterLogin');
      setLocation(redirectPath);
    } else {
      setLocation('/');
    }
  }
}, [user, setLocation]);

if (user) {
  return null; // Evita flash de contenido
}
```

## 🔐 Credenciales de Admin para Pruebas

### Usuario Admin Principal:
- **Email:** `admin@refurbswap.com`
- **Contraseña:** `Admin123!`
- **Permisos:** Full admin access

### Otros usuarios admin existentes:
1. `admin@lacapital.es`
2. `admin-4TmI4S@elefante.com`
3. `pablo@elefanterefurb.com`

## 🧪 Cómo Probar

### Test 1: Acceso directo a `/admin` sin login
```bash
# 1. Abre el navegador en modo incógnito
# 2. Navega a: http://localhost:5000/admin
# 3. Deberías ser redirigido a /auth
# 4. Inicia sesión con: admin@refurbswap.com / Admin123!
# 5. ✅ Deberías ser redirigido automáticamente a /admin
```

### Test 2: Login directo
```bash
# 1. Abre el navegador en modo incógnito
# 2. Navega a: http://localhost:5000/auth
# 3. Inicia sesión con: admin@refurbswap.com / Admin123!
# 4. ✅ Deberías ser redirigido a / (home)
```

### Test 3: Múltiples rutas protegidas
```bash
# 1. Intenta acceder a: http://localhost:5000/dashboard
# 2. Inicia sesión
# 3. ✅ Deberías ser redirigido a /dashboard

# 4. Cierra sesión
# 5. Intenta acceder a: http://localhost:5000/orders
# 6. Inicia sesión
# 7. ✅ Deberías ser redirigido a /orders
```

## 📊 Rutas Protegidas que Funcionan

Todas estas rutas ahora mantienen correctamente la URL después del login:

- ✅ `/admin` - Panel de administración
- ✅ `/dashboard` - Panel de usuario
- ✅ `/orders` - Lista de pedidos
- ✅ `/orders/:id` - Detalle de pedido
- ✅ `/notification-preferences` - Preferencias de notificaciones

## 🎯 Beneficios

1. ✅ **Mejor UX**: Los usuarios llegan a donde querían ir
2. ✅ **URLs directas funcionan**: Puedes compartir links a `/admin` o `/dashboard`
3. ✅ **Sin bucles de redirección**: Solución limpia sin race conditions
4. ✅ **Debugging fácil**: Console.logs muestran el flujo de redirección
5. ✅ **Funciona con múltiples rutas**: No solo `/admin`, sino todas las rutas protegidas

## 🔧 Mantenimiento

### Para añadir nuevas rutas protegidas:
```tsx
// En App.tsx
<ProtectedRoute path="/nueva-ruta" component={NuevoComponente} />
```

La redirección funcionará automáticamente sin cambios adicionales.

### Para cambiar el comportamiento de redirección por defecto:
```tsx
// En auth.tsx, línea ~85
} else {
  console.log('[AUTH] Redirecting to home');
  setLocation('/dashboard'); // Cambiar de '/' a '/dashboard' por ejemplo
}
```

---

**Fecha de corrección**: 19 de Octubre 2025  
**Verificado**: ✅ Funcionando correctamente  
**Scripts de utilidad creados**: 
- `check-admins.cjs` - Listar admins en BD
- `create-admin.cjs` - Crear usuario admin
- `test-admin-login.cjs` - Probar login admin
