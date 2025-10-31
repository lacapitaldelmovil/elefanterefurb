/**
 * Google Shopping Feed Generator
 * Genera feed XML compatible con Google Merchant Center
 * https://support.google.com/merchants/answer/7052112
 */

import { db } from './db';
import { products as productsTable } from '@shared/schema';
import { sql } from 'drizzle-orm';
import type { Product } from '@shared/schema';

interface GoogleShoppingProduct {
  id: string;
  title: string;
  description: string;
  link: string;
  imageLink: string;
  additionalImageLinks: string[];
  price: string;
  availability: 'in_stock' | 'out_of_stock' | 'preorder' | 'backorder';
  condition: 'new' | 'refurbished' | 'used';
  brand: string;
  gtin?: string;
  mpn?: string;
  googleProductCategory?: string;
  productType?: string;
  customLabels?: {
    label0?: string;
    label1?: string;
    label2?: string;
    label3?: string;
    label4?: string;
  };
}

/**
 * Mapea condición interna a formato Google Shopping
 */
function mapCondition(condition: string): 'new' | 'refurbished' | 'used' {
  const conditionMap: Record<string, 'new' | 'refurbished' | 'used'> = {
    'A': 'refurbished', // Como nuevo
    'B': 'refurbished', // Muy bueno
    'C': 'used',        // Bueno
    'D': 'used',        // Aceptable
  };
  return conditionMap[condition] || 'refurbished';
}

/**
 * Genera el feed XML para Google Shopping
 */
export async function generateGoogleShoppingFeed(baseUrl: string = 'https://lacapitaldelmovil.com'): Promise<string> {
  try {
    // Obtener productos activos con stock
    const activeProducts = await db
      .select()
      .from(productsTable)
      .where(
        sql`${productsTable.isActive} = true AND ${productsTable.stockQuantity} > 0`
      );

    // Convertir productos al formato Google Shopping
    const googleProducts: GoogleShoppingProduct[] = activeProducts.map((product: Product) => {
      const productUrl = `${baseUrl}/products/${product.id}`;
      const images = Array.isArray(product.images) ? product.images : [];
      const mainImage = images[0] || `${baseUrl}/assets/placeholder-product.jpg`;
      const additionalImages = images.slice(1, 11); // Google permite max 10 imágenes adicionales

      return {
        id: product.id,
        title: `${product.name} ${product.storage} ${product.color} - ${product.condition}`.substring(0, 150), // Max 150 caracteres
        description: (product.description || `${product.name} reacondicionado en excelente estado. ${product.storage} de almacenamiento en color ${product.color}. Garantía de 12 meses incluida.`).substring(0, 5000), // Max 5000 caracteres
        link: productUrl,
        imageLink: mainImage,
        additionalImageLinks: additionalImages,
        price: `${product.priceEur} EUR`, // Formato: "123.45 EUR"
        availability: product.stockQuantity > 0 ? 'in_stock' : 'out_of_stock',
        condition: mapCondition(product.condition),
        brand: 'Apple', // Marca principal
        mpn: `${product.model}-${product.storage}-${product.color}`.toUpperCase(), // Manufacturer Part Number
        googleProductCategory: '267', // Categoría Google: Electronics > Communications > Telephony > Mobile Phones
        productType: `Electronics > Mobile Phones > ${product.model}`,
        customLabels: {
          label0: product.category || 'smartphones', // Categoría personalizada
          label1: product.condition, // Estado del producto
          label2: `${product.batteryHealth}%`, // Salud de batería
          label3: product.storage, // Almacenamiento
          label4: product.isPlatformOwned ? 'owned' : 'vendor', // Tipo de inventario
        }
      };
    });

    // Generar XML
    const xml = generateXML(googleProducts);
    return xml;
  } catch (error) {
    console.error('Error generating Google Shopping feed:', error);
    throw error;
  }
}

/**
 * Genera el XML del feed
 */
function generateXML(products: GoogleShoppingProduct[]): string {
  const escapeXml = (str: string): string => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  };

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>La Capital del Móvil - iPhone Reacondicionados</title>
    <link>https://lacapitaldelmovil.com</link>
    <description>Los mejores iPhone reacondicionados con garantía de 12 meses. Calidad certificada y precios increíbles.</description>
`;

  products.forEach(product => {
    xml += `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(product.title)}</g:title>
      <g:description>${escapeXml(product.description)}</g:description>
      <g:link>${escapeXml(product.link)}</g:link>
      <g:image_link>${escapeXml(product.imageLink)}</g:image_link>
`;

    // Imágenes adicionales
    product.additionalImageLinks.forEach(imageUrl => {
      xml += `      <g:additional_image_link>${escapeXml(imageUrl)}</g:additional_image_link>
`;
    });

    xml += `      <g:price>${escapeXml(product.price)}</g:price>
      <g:availability>${product.availability}</g:availability>
      <g:condition>${product.condition}</g:condition>
      <g:brand>${escapeXml(product.brand)}</g:brand>
`;

    if (product.mpn) {
      xml += `      <g:mpn>${escapeXml(product.mpn)}</g:mpn>
`;
    }

    if (product.googleProductCategory) {
      xml += `      <g:google_product_category>${product.googleProductCategory}</g:google_product_category>
`;
    }

    if (product.productType) {
      xml += `      <g:product_type>${escapeXml(product.productType)}</g:product_type>
`;
    }

    // Custom labels
    if (product.customLabels) {
      if (product.customLabels.label0) {
        xml += `      <g:custom_label_0>${escapeXml(product.customLabels.label0)}</g:custom_label_0>
`;
      }
      if (product.customLabels.label1) {
        xml += `      <g:custom_label_1>${escapeXml(product.customLabels.label1)}</g:custom_label_1>
`;
      }
      if (product.customLabels.label2) {
        xml += `      <g:custom_label_2>${escapeXml(product.customLabels.label2)}</g:custom_label_2>
`;
      }
      if (product.customLabels.label3) {
        xml += `      <g:custom_label_3>${escapeXml(product.customLabels.label3)}</g:custom_label_3>
`;
      }
      if (product.customLabels.label4) {
        xml += `      <g:custom_label_4>${escapeXml(product.customLabels.label4)}</g:custom_label_4>
`;
      }
    }

    xml += `    </item>
`;
  });

  xml += `  </channel>
</rss>`;

  return xml;
}

/**
 * Genera feed para productos en oferta
 */
export async function generatePromotionsFeed(baseUrl: string = 'https://lacapitaldelmovil.com'): Promise<string> {
  try {
    // Obtener productos con descuento
    const promoProducts = await db
      .select()
      .from(productsTable)
      .where(
        sql`${productsTable.isActive} = true 
        AND ${productsTable.stockQuantity} > 0 
        AND ${productsTable.originalPrice} IS NOT NULL 
        AND CAST(${productsTable.price} AS DECIMAL) < CAST(${productsTable.originalPrice} AS DECIMAL)`
      );

    const googleProducts: GoogleShoppingProduct[] = promoProducts.map((product: Product) => {
      const images = Array.isArray(product.images) ? product.images : [];
      const mainImage = images[0] || `${baseUrl}/assets/placeholder-product.jpg`;

      // Calcular descuento
      const price = parseFloat(product.priceEur);
      const originalPrice = parseFloat(product.originalPriceEur || product.priceEur);
      const discount = Math.round(((originalPrice - price) / originalPrice) * 100);

      return {
        id: product.id,
        title: `${product.name} ${product.storage} ${product.color} - ¡${discount}% OFF!`.substring(0, 150),
        description: `${product.description || `${product.name} reacondicionado`}. Precio original ${originalPrice}€, ahora solo ${price}€. ¡Ahorra ${discount}%!`.substring(0, 5000),
        link: `${baseUrl}/products/${product.id}`,
        imageLink: mainImage,
        additionalImageLinks: images.slice(1, 11),
        price: `${product.priceEur} EUR`,
        availability: 'in_stock',
        condition: mapCondition(product.condition),
        brand: 'Apple',
        mpn: `${product.model}-${product.storage}-${product.color}`.toUpperCase(),
        googleProductCategory: '267',
        productType: `Electronics > Mobile Phones > ${product.model}`,
        customLabels: {
          label0: 'promotion',
          label1: `${discount}% OFF`,
          label2: `${product.batteryHealth}%`,
          label3: product.storage,
          label4: 'limited_offer',
        }
      };
    });

    return generateXML(googleProducts);
  } catch (error) {
    console.error('Error generating promotions feed:', error);
    throw error;
  }
}
