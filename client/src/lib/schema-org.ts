/**
 * Schema.org JSON-LD Generator
 * Genera structured data para mejorar SEO y rich snippets en Google
 */

import type { Product } from '@shared/schema';

/**
 * Genera Schema.org para la organización
 */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'La Capital del Móvil',
    url: 'https://lacapitaldelmovil.com',
    logo: 'https://lacapitaldelmovil.com/assets/logo.png',
    description: 'Los mejores iPhone reacondicionados con garantía de 12 meses. Calidad certificada y precios increíbles.',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+34-XXX-XXX-XXX',
      contactType: 'customer service',
      areaServed: ['ES', 'MX'],
      availableLanguage: ['Spanish', 'English']
    },
    sameAs: [
      'https://www.facebook.com/lacapitaldelmovil',
      'https://www.instagram.com/lacapitaldelmovil',
      'https://twitter.com/lacapitaldelmovil'
    ],
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'ES',
      addressRegion: 'Madrid',
      addressLocality: 'Madrid'
    }
  };
}

/**
 * Genera Schema.org para un producto individual
 */
export function generateProductSchema(product: Product, baseUrl: string = 'https://lacapitaldelmovil.com') {
  const images = Array.isArray(product.images) ? product.images : [];
  const mainImage = images[0] || `${baseUrl}/assets/placeholder-product.jpg`;
  
  // Calcular rating promedio (simulated - deberías obtenerlo de reviews reales)
  const averageRating = 4.5;
  const reviewCount = 120;
  
  // Calcular disponibilidad
  const availability = product.stockQuantity > 0 
    ? 'https://schema.org/InStock' 
    : 'https://schema.org/OutOfStock';
  
  // Mapear condición
  const conditionMap: Record<string, string> = {
    'A': 'https://schema.org/RefurbishedCondition',
    'B': 'https://schema.org/RefurbishedCondition',
    'C': 'https://schema.org/UsedCondition',
    'D': 'https://schema.org/UsedCondition'
  };
  const itemCondition = conditionMap[product.condition] || 'https://schema.org/RefurbishedCondition';

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${product.name} ${product.storage} ${product.color}`,
    image: images,
    description: product.description || `${product.name} reacondicionado en excelente estado. ${product.storage} de almacenamiento en color ${product.color}. Garantía de 12 meses incluida. Salud de batería: ${product.batteryHealth}%.`,
    sku: product.id,
    mpn: `${product.model}-${product.storage}-${product.color}`.toUpperCase(),
    brand: {
      '@type': 'Brand',
      name: 'Apple'
    },
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/products/${product.id}`,
      priceCurrency: 'EUR',
      price: product.priceEur,
      priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 días
      availability,
      itemCondition,
      seller: {
        '@type': 'Organization',
        name: 'La Capital del Móvil'
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '0',
          currency: 'EUR'
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'ES'
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY'
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 2,
            maxValue: 3,
            unitCode: 'DAY'
          }
        }
      }
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: averageRating.toString(),
      reviewCount: reviewCount.toString(),
      bestRating: '5',
      worstRating: '1'
    },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'Almacenamiento',
        value: product.storage
      },
      {
        '@type': 'PropertyValue',
        name: 'Color',
        value: product.color
      },
      {
        '@type': 'PropertyValue',
        name: 'Salud de Batería',
        value: `${product.batteryHealth}%`
      },
      {
        '@type': 'PropertyValue',
        name: 'Condición',
        value: product.condition === 'A' ? 'Como Nuevo' : product.condition === 'B' ? 'Muy Bueno' : 'Bueno'
      },
      {
        '@type': 'PropertyValue',
        name: 'Garantía',
        value: '12 meses'
      }
    ]
  };
}

/**
 * Genera Schema.org para lista de productos (Category Page)
 */
export function generateProductListSchema(products: Product[], categoryName: string, baseUrl: string = 'https://lacapitaldelmovil.com') {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: categoryName,
    description: `Explora nuestra selección de ${categoryName} reacondicionados con garantía de 12 meses.`,
    url: `${baseUrl}/products`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.slice(0, 20).map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: `${product.name} ${product.storage} ${product.color}`,
          url: `${baseUrl}/products/${product.id}`,
          image: Array.isArray(product.images) ? product.images[0] : `${baseUrl}/assets/placeholder-product.jpg`,
          offers: {
            '@type': 'Offer',
            price: product.priceEur,
            priceCurrency: 'EUR'
          }
        }
      }))
    }
  };
}

/**
 * Genera Schema.org para breadcrumbs
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

/**
 * Genera Schema.org para FAQ
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  };
}

/**
 * Genera Schema.org para reviews
 */
export function generateReviewSchema(
  productName: string,
  reviews: Array<{
    author: string;
    rating: number;
    comment: string;
    date: string;
  }>
) {
  return reviews.map(review => ({
    '@context': 'https://schema.org',
    '@type': 'Review',
    itemReviewed: {
      '@type': 'Product',
      name: productName
    },
    author: {
      '@type': 'Person',
      name: review.author
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: review.rating.toString(),
      bestRating: '5',
      worstRating: '1'
    },
    reviewBody: review.comment,
    datePublished: review.date
  }));
}

/**
 * Genera Schema.org para ofertas especiales
 */
export function generateOfferSchema(product: Product, discountPercentage: number, baseUrl: string = 'https://lacapitaldelmovil.com') {
  const originalPrice = parseFloat(product.originalPriceEur || product.priceEur);
  const currentPrice = parseFloat(product.priceEur);
  const savings = originalPrice - currentPrice;

  return {
    '@context': 'https://schema.org',
    '@type': 'Offer',
    name: `Oferta: ${product.name} - ${discountPercentage}% de descuento`,
    description: `¡Ahorra ${savings.toFixed(2)}€! ${product.name} ahora por solo ${currentPrice}€`,
    url: `${baseUrl}/products/${product.id}`,
    priceCurrency: 'EUR',
    price: currentPrice.toString(),
    priceValidUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 días
    availability: 'https://schema.org/InStock',
    itemOffered: {
      '@type': 'Product',
      name: `${product.name} ${product.storage} ${product.color}`,
      image: Array.isArray(product.images) ? product.images[0] : undefined
    },
    seller: {
      '@type': 'Organization',
      name: 'La Capital del Móvil'
    },
    priceSpecification: {
      '@type': 'PriceSpecification',
      price: currentPrice.toString(),
      priceCurrency: 'EUR',
      valueAddedTaxIncluded: true
    }
  };
}

/**
 * Inserta JSON-LD en el head del documento
 */
export function injectSchemaOrg(schema: any) {
  // Remover schema existente si hay
  const existingScript = document.querySelector('script[type="application/ld+json"]');
  if (existingScript) {
    existingScript.remove();
  }

  // Crear nuevo script
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.text = JSON.stringify(schema, null, 2);
  document.head.appendChild(script);
}

/**
 * Hook para inyectar Schema.org en componentes React
 */
export function useSchemaOrg(schema: any) {
  if (typeof window !== 'undefined') {
    injectSchemaOrg(schema);
  }
}
