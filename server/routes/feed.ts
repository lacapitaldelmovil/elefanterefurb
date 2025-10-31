/**
 * Feed Routes
 * Endpoints para feeds XML de Google Shopping
 */

import { Router, type Request, type Response } from 'express';
import { generateGoogleShoppingFeed, generatePromotionsFeed } from '../google-shopping';

const router = Router();

/**
 * GET /feed/google-shopping.xml
 * Feed principal de Google Shopping
 */
router.get('/google-shopping.xml', async (req: Request, res: Response) => {
  try {
    // Obtener URL base del request
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;

    // Generar feed
    const xml = await generateGoogleShoppingFeed(baseUrl);

    // Configurar headers
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache 1 hora
    
    // Enviar XML
    res.send(xml);
  } catch (error) {
    console.error('Error serving Google Shopping feed:', error);
    res.status(500).send('<?xml version="1.0"?><error>Internal Server Error</error>');
  }
});

/**
 * GET /feed/promotions.xml
 * Feed de productos en promoción
 */
router.get('/promotions.xml', async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;

    const xml = await generatePromotionsFeed(baseUrl);

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    
    res.send(xml);
  } catch (error) {
    console.error('Error serving promotions feed:', error);
    res.status(500).send('<?xml version="1.0"?><error>Internal Server Error</error>');
  }
});

/**
 * GET /feed/preview
 * Vista previa del feed en formato legible
 */
router.get('/preview', async (req: Request, res: Response) => {
  try {
    const protocol = req.protocol;
    const host = req.get('host');
    const baseUrl = `${protocol}://${host}`;

    const xml = await generateGoogleShoppingFeed(baseUrl);
    
    // Contar productos
    const productCount = (xml.match(/<item>/g) || []).length;

    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Google Shopping Feed Preview</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 1200px; margin: 50px auto; padding: 20px; }
            .header { background: #4285f4; color: white; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
            .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
            .stat-card { background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #4285f4; }
            .stat-value { font-size: 32px; font-weight: bold; color: #4285f4; }
            .stat-label { color: #666; margin-top: 5px; }
            .links { background: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
            .link-item { margin: 15px 0; padding: 15px; background: #f8f9fa; border-radius: 4px; }
            .link-item a { color: #4285f4; text-decoration: none; font-weight: bold; }
            .link-item a:hover { text-decoration: underline; }
            .description { color: #666; font-size: 14px; margin-top: 5px; }
            pre { background: #f8f9fa; padding: 20px; border-radius: 8px; overflow-x: auto; }
            code { font-family: 'Courier New', monospace; font-size: 14px; }
            .success { color: #34a853; }
            .warning { color: #fbbc04; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🛍️ Google Shopping Feed</h1>
            <p>Feed XML generado automáticamente para Google Merchant Center</p>
          </div>

          <div class="stats">
            <div class="stat-card">
              <div class="stat-value">${productCount}</div>
              <div class="stat-label">Productos en Feed</div>
            </div>
            <div class="stat-card">
              <div class="stat-value success">✓</div>
              <div class="stat-label">Feed Activo</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${new Date().toLocaleDateString('es-ES')}</div>
              <div class="stat-label">Última Actualización</div>
            </div>
          </div>

          <div class="links">
            <h2>📋 Feeds Disponibles</h2>
            
            <div class="link-item">
              <a href="/feed/google-shopping.xml" target="_blank">
                📦 Feed Principal - Google Shopping
              </a>
              <div class="description">
                Feed completo con todos los productos activos en stock.<br>
                URL: <code>${baseUrl}/feed/google-shopping.xml</code>
              </div>
            </div>

            <div class="link-item">
              <a href="/feed/promotions.xml" target="_blank">
                🏷️ Feed de Promociones
              </a>
              <div class="description">
                Solo productos con descuento activo.<br>
                URL: <code>${baseUrl}/feed/promotions.xml</code>
              </div>
            </div>

            <h2 style="margin-top: 40px;">🚀 Configuración en Google Merchant Center</h2>
            
            <ol>
              <li>
                <strong>Crear cuenta:</strong> Accede a 
                <a href="https://merchants.google.com" target="_blank">Google Merchant Center</a>
              </li>
              <li>
                <strong>Verificar dominio:</strong> Verifica la propiedad de tu sitio web
              </li>
              <li>
                <strong>Añadir feed:</strong> Products → Feeds → Añadir feed
              </li>
              <li>
                <strong>Configurar URL:</strong> Pega la URL del feed:<br>
                <code>${baseUrl}/feed/google-shopping.xml</code>
              </li>
              <li>
                <strong>Programar:</strong> Configura actualización automática cada 1 hora
              </li>
            </ol>

            <h3>📊 Requisitos del Feed</h3>
            <ul>
              <li>✅ Formato: RSS 2.0 XML</li>
              <li>✅ Encoding: UTF-8</li>
              <li>✅ Campos obligatorios: ID, Title, Description, Link, Image, Price, Availability, Condition</li>
              <li>✅ Imágenes: Mínimo 100x100px, recomendado 800x800px</li>
              <li>✅ URLs: Absolutas y accesibles públicamente</li>
            </ul>

            <h3>🎯 Optimizaciones Incluidas</h3>
            <ul>
              <li>✅ Títulos optimizados con palabras clave</li>
              <li>✅ Descripciones enriquecidas</li>
              <li>✅ Múltiples imágenes por producto</li>
              <li>✅ Categorización correcta (Google Product Category: 267)</li>
              <li>✅ Custom labels para segmentación</li>
              <li>✅ MPN (Manufacturer Part Number)</li>
              <li>✅ Marca (Brand): Apple</li>
            </ul>
          </div>

          <h2 style="margin-top: 40px;">🔍 Vista Previa del XML</h2>
          <pre><code>${xml.substring(0, 2000).replace(/</g, '&lt;').replace(/>/g, '&gt;')}...</code></pre>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Error in feed preview:', error);
    res.status(500).send('Error generating preview');
  }
});

export default router;
