# 🛍️ Guía Completa de Google Shopping para La Capital del Móvil

## 📋 Resumen

Tu tienda ahora genera automáticamente feeds XML compatibles con **Google Merchant Center** para que tus productos aparezcan directamente en Google Shopping con fotos, precios y disponibilidad en tiempo real.

---

## 🚀 URLs de los Feeds

### Feed Principal
```
https://lacapitaldelmovil.com/feed/google-shopping.xml
```
- ✅ Todos los productos activos con stock
- ✅ Actualización automática en tiempo real
- ✅ Compatible con Google Merchant Center

### Feed de Promociones
```
https://lacapitaldelmovil.com/feed/promotions.xml
```
- ✅ Solo productos con descuento
- ✅ Etiquetas especiales de oferta
- ✅ Ideal para campañas de marketing

### Vista Previa
```
https://lacapitaldelmovil.com/feed/preview
```
- 📊 Estadísticas del feed
- 🔍 Vista previa del XML
- 📖 Instrucciones de configuración

---

## 🎯 Configuración en Google Merchant Center

### Paso 1: Crear Cuenta en Google Merchant Center

1. Ve a [Google Merchant Center](https://merchants.google.com)
2. Haz clic en **"Empezar"**
3. Inicia sesión con tu cuenta de Google
4. Completa la información de tu empresa:
   - **Nombre del negocio**: La Capital del Móvil
   - **País**: España
   - **Zona horaria**: Europe/Madrid

### Paso 2: Verificar y Reclamar tu Sitio Web

1. En el panel de Merchant Center, ve a **"Configuración" → "Sitio web"**
2. Ingresa tu URL: `https://lacapitaldelmovil.com`
3. Elige un método de verificación:

#### Opción A: Etiqueta HTML (Recomendado)
```html
<!-- Agregar en <head> de index.html -->
<meta name="google-site-verification" content="TU_CODIGO_AQUI" />
```

#### Opción B: Archivo HTML
```bash
# Descargar archivo de Google y colocar en:
/public/google-verification-file.html
```

#### Opción C: Google Analytics
- Si ya tienes Google Analytics instalado, selecciona esta opción

4. Haz clic en **"Verificar URL"**
5. Una vez verificado, haz clic en **"Reclamar URL"**

### Paso 3: Configurar Información de Envío

1. Ve a **"Configuración" → "Envío y devoluciones"**
2. Crea una zona de envío para España:
   - **Zona**: España
   - **Tiempo de envío**: 2-3 días hábiles
   - **Costo de envío**: Gratis para pedidos > 50€
3. Guarda la configuración

### Paso 4: Configurar Impuestos

1. Ve a **"Configuración" → "Impuestos"**
2. Para España:
   - **IVA**: 21%
   - Marca "Los precios incluyen IVA"
3. Guarda la configuración

### Paso 5: Añadir Feed de Productos

1. Ve a **"Productos" → "Feeds"**
2. Haz clic en **"+"** (Añadir feed)
3. Selecciona:
   - **País de venta**: España
   - **Idioma**: Español
   - **Destinos**: Shopping ads y Fichas de producto gratuitas
4. Haz clic en **"Continuar"**

5. Configuración del feed:
   - **Nombre del feed**: "Productos La Capital del Móvil"
   - **Método de entrada**: Fetch programado
   - **URL del archivo**: `https://lacapitaldelmovil.com/feed/google-shopping.xml`
   - **Frecuencia**: Cada hora
   - **Hora de recuperación**: (cualquier hora)

6. Haz clic en **"Crear feed"**

### Paso 6: Verificar el Feed

1. Google procesará el feed (puede tardar unos minutos)
2. Ve a **"Productos" → "Diagnóstico"**
3. Verifica que no haya errores:
   - ✅ Verde: Todo correcto
   - ⚠️ Amarillo: Advertencias (revisar)
   - ❌ Rojo: Errores críticos (corregir)

---

## 📊 Datos Incluidos en el Feed

### Información Obligatoria
- ✅ **ID único** del producto
- ✅ **Título** optimizado (max 150 caracteres)
- ✅ **Descripción** completa (max 5000 caracteres)
- ✅ **URL** del producto
- ✅ **Imagen principal** (mínimo 100x100px)
- ✅ **Precio** en EUR
- ✅ **Disponibilidad** (in_stock, out_of_stock)
- ✅ **Condición** (refurbished, used)
- ✅ **Marca** (Apple)

### Información Adicional
- ✅ **Imágenes adicionales** (hasta 10)
- ✅ **MPN** (Número de parte del fabricante)
- ✅ **Categoría de Google** (267 - Teléfonos Móviles)
- ✅ **Tipo de producto** personalizado
- ✅ **Etiquetas personalizadas**:
  - Label 0: Categoría (smartphones, cameras, etc.)
  - Label 1: Condición (A, B, C)
  - Label 2: Salud de batería (ej: 95%)
  - Label 3: Almacenamiento (64GB, 128GB, etc.)
  - Label 4: Tipo de inventario (owned, vendor)

---

## 🎨 Optimizaciones Incluidas

### Títulos SEO-Optimizados
```
iPhone 15 Pro Max 256GB Natural Titanium - A
iPhone 14 Pro 128GB Space Black - A
iPhone 13 128GB Blue - B
```

### Descripciones Enriquecidas
```
iPhone 15 Pro Max reacondicionado en excelente estado. 
256GB de almacenamiento en color Natural Titanium. 
Garantía de 12 meses incluida. Batería al 98%.
```

### URLs Limpias
```
https://lacapitaldelmovil.com/products/uuid-del-producto
```

### Imágenes de Alta Calidad
- Mínimo: 100x100px
- Recomendado: 800x800px o superior
- Formato: JPG, PNG, WebP
- Fondo: Preferiblemente blanco

---

## 📈 Activar Google Shopping Ads

### Paso 1: Vincular Google Ads

1. En Google Merchant Center, ve a **"Configuración" → "Cuentas vinculadas"**
2. Haz clic en **"Vincular cuenta"** en la sección Google Ads
3. Ingresa tu ID de Google Ads (o crea una cuenta nueva)
4. Acepta los términos y condiciones

### Paso 2: Crear Campaña de Shopping

1. Ve a [Google Ads](https://ads.google.com)
2. Haz clic en **"+ Nueva campaña"**
3. Selecciona objetivo: **"Ventas"** o **"Tráfico del sitio web"**
4. Tipo de campaña: **"Shopping"**
5. Selecciona tu cuenta de Merchant Center
6. Configuración de la campaña:
   - **Nombre**: "Shopping - iPhones Reacondicionados"
   - **Prioridad**: Media
   - **Ubicación**: España
   - **Presupuesto diario**: €10-50 (según tu capacidad)
   - **Estrategia de puja**: CPC manual o CPC mejorado

### Paso 3: Configurar Grupos de Productos

1. Crea grupos de productos por:
   - **Marca**: Apple
   - **Categoría**: iPhone 15, iPhone 14, iPhone 13, etc.
   - **Condición**: A (Como nuevo), B (Muy bueno), C (Bueno)
   - **Precio**: Rangos (0-400€, 400-800€, 800+€)

2. Establece pujas personalizadas:
   - iPhone 15 Pro Max: €1.50 - €2.00
   - iPhone 14 Pro: €1.00 - €1.50
   - iPhone 13: €0.75 - €1.00
   - iPhone 12: €0.50 - €0.75

---

## 🎯 Fichas de Producto Gratuitas

### Activar Listados Gratuitos

1. En Google Merchant Center, ve a **"Crecimiento" → "Gestionar programas"**
2. Busca **"Fichas de producto gratuitas"**
3. Haz clic en **"Comenzar"**
4. Selecciona los países donde mostrar productos
5. Acepta los términos

### Beneficios
- ✅ Aparece en Google Shopping **sin costo**
- ✅ Muestra en pestaña "Shopping" de Google
- ✅ Aumenta visibilidad orgánica
- ✅ Complementa tus anuncios de pago

---

## 🔄 Actualizaciones Automáticas

### Frecuencia de Actualización

El feed se actualiza **automáticamente cada hora** con:
- ✅ Nuevos productos añadidos al inventario
- ✅ Cambios de precio
- ✅ Cambios de disponibilidad (stock)
- ✅ Productos eliminados o desactivados

### Caché del Feed

- **Caché del servidor**: 1 hora
- **Google Merchant Center**: 1 hora (configurable)
- **Actualización recomendada**: Cada 1-2 horas

---

## 📱 Ejemplo de Cómo se Verá

### En Google Shopping
```
┌─────────────────────────────────────┐
│  [Imagen del iPhone]                │
│                                     │
│  iPhone 15 Pro Max 256GB           │
│  Natural Titanium - A               │
│                                     │
│  €1,049.00                         │
│  La Capital del Móvil              │
│  ⭐⭐⭐⭐⭐ (4.8)                    │
│  Envío gratis                       │
└─────────────────────────────────────┘
```

### En Resultados de Búsqueda
```
iPhone 15 Pro Max - Google Shopping

iPhone 15 Pro Max 256GB - €1,049   iPhone 15 Pro 256GB - €949
[Imagen]                           [Imagen]
La Capital del Móvil              La Capital del Móvil
```

---

## 🛠️ Solución de Problemas Comunes

### Feed No Se Carga

**Síntomas**: Google muestra error "No se puede recuperar el feed"

**Soluciones**:
1. Verifica que la URL sea accesible públicamente:
   ```bash
   curl https://lacapitaldelmovil.com/feed/google-shopping.xml
   ```
2. Comprueba que el servidor esté activo
3. Verifica que no haya restricciones de robots.txt
4. Revisa los logs del servidor

### Productos Rechazados

**Problema**: "Datos de producto incompletos"

**Solución**: Asegúrate de que cada producto tenga:
- Título único
- Descripción completa
- Imagen válida (URL accesible)
- Precio en formato correcto (XXX.XX EUR)

**Problema**: "Imagen no disponible"

**Solución**:
1. Verifica que las URLs de imágenes sean absolutas
2. Comprueba que las imágenes sean accesibles públicamente
3. Asegúrate de que las imágenes sean > 100x100px

### Advertencias de Calidad

**Advertencia**: "Título demasiado corto"

**Solución**: Los títulos deben tener al menos 20 caracteres

**Advertencia**: "Falta descripción detallada"

**Solución**: Las descripciones deben tener al menos 100 caracteres

---

## 📊 Métricas a Monitorear

### En Google Merchant Center

1. **Impresiones**: Cuántas veces se muestran tus productos
2. **Clics**: Cuántas personas hacen clic
3. **CTR** (Click-Through Rate): % de impresiones que resultan en clics
4. **Conversiones**: Ventas generadas

### En Google Analytics

1. **Tráfico de Google Shopping**: 
   - Source: google
   - Medium: cpc (Shopping Ads) o organic (Fichas gratuitas)
2. **Tasa de conversión**: % de visitantes que compran
3. **Valor promedio del pedido**
4. **ROI** de Shopping Ads

---

## 🎯 Mejores Prácticas

### Optimización de Títulos
```
✅ BIEN: "iPhone 15 Pro Max 256GB Natural Titanium Reacondicionado"
❌ MAL: "iPhone 15"
```

### Optimización de Precios
- ✅ Mantén precios competitivos
- ✅ Actualiza frecuentemente
- ✅ Usa promociones para destacar

### Optimización de Imágenes
- ✅ Usa fotos profesionales
- ✅ Fondo blanco o neutro
- ✅ Muestra el producto completo
- ✅ Incluye múltiples ángulos

### Gestión de Inventario
- ✅ Marca como "out_of_stock" cuando no haya disponibilidad
- ✅ Actualiza el feed rápidamente cuando cambie el stock
- ✅ Elimina productos descontinuados

---

## 🚀 Próximos Pasos

### Corto Plazo (1-2 semanas)
1. ✅ Configurar Google Merchant Center
2. ✅ Verificar y reclamar sitio web
3. ✅ Añadir feed de productos
4. ✅ Activar fichas gratuitas
5. ✅ Crear primera campaña de Shopping Ads (presupuesto bajo)

### Medio Plazo (1 mes)
1. ✅ Optimizar títulos y descripciones
2. ✅ Mejorar imágenes de productos
3. ✅ Segmentar campañas por modelo de iPhone
4. ✅ Implementar Google Analytics 4
5. ✅ Configurar conversiones

### Largo Plazo (3+ meses)
1. ✅ Escalar presupuesto de Shopping Ads
2. ✅ Implementar remarketing dinámico
3. ✅ A/B testing de imágenes y precios
4. ✅ Expandir a otros países (México, Portugal)
5. ✅ Integrar con Google Analytics para remarketing

---

## 📞 Soporte

### Documentación Oficial
- [Google Merchant Center Help](https://support.google.com/merchants)
- [Shopping Ads Best Practices](https://support.google.com/google-ads/answer/2454022)
- [Feed Specification](https://support.google.com/merchants/answer/7052112)

### Recursos Adicionales
- [Google Shopping Tutorial](https://www.youtube.com/googleads)
- [Merchant Center Community](https://support.google.com/merchants/community)

---

## ✅ Checklist de Implementación

### Configuración Inicial
- [ ] Crear cuenta en Google Merchant Center
- [ ] Verificar sitio web
- [ ] Reclamar sitio web
- [ ] Configurar envío y devoluciones
- [ ] Configurar impuestos
- [ ] Añadir feed de productos
- [ ] Verificar que el feed se procese sin errores

### Optimización
- [ ] Revisar títulos de productos
- [ ] Mejorar descripciones
- [ ] Optimizar imágenes (mínimo 800x800px)
- [ ] Configurar etiquetas personalizadas
- [ ] Activar fichas de producto gratuitas

### Publicidad
- [ ] Vincular cuenta de Google Ads
- [ ] Crear primera campaña de Shopping
- [ ] Configurar grupos de productos
- [ ] Establecer presupuesto inicial
- [ ] Configurar seguimiento de conversiones

### Monitoreo
- [ ] Configurar Google Analytics 4
- [ ] Revisar diagnóstico de productos semanalmente
- [ ] Monitorear métricas de campaña
- [ ] Ajustar pujas según rendimiento
- [ ] Optimizar productos con bajo rendimiento

---

¡Tu tienda está lista para aparecer en Google Shopping! 🎉
