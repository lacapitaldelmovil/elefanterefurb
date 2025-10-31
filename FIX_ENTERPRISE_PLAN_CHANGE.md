# Fix: Cambio de Plan de Taller No Funciona

## Problema
En el panel de administración, al hacer clic en "Cambiar" en los planes de suscripción para un taller empresarial (#88), no se actualiza el plan.

## Causa
La funcionalidad de cambio de plan para empresas/talleres no está completamente implementada en el frontend.

## Solución Necesaria

### 1. Backend (Ya existe)
El backend ya tiene los endpoints necesarios:
- `PATCH /api/subscriptions/:id` - Actualizar suscripción
- `POST /api/subscriptions` - Crear nueva suscripción

### 2. Frontend - Necesita implementación

Se necesita:
1. Un modal o diálogo para confirmar el cambio de plan
2. Handler para llamar a la API y actualizar el plan
3. Validación y manejo de errores
4. Actualización de la UI después del cambio

## Estado Actual
- ✅ Backend funcionando
- ❌ Frontend sin handler de cambio de plan
- ❌ Sin confirmación de cambio
- ❌ Sin actualización de UI

## Próximos Pasos
1. Identificar el componente exacto que muestra la información del taller
2. Agregar mutation para cambiar el plan
3. Implementar confirmación antes del cambio
4. Actualizar el estado después del cambio exitoso
