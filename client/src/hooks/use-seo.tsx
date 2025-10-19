import { useEffect } from "react";

interface SEOConfig {
  title: string;
  description: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: "website" | "product" | "article";
  price?: string | number;
  currency?: string;
  brand?: string;
  availability?: "InStock" | "OutOfStock" | "PreOrder";
}

const DEFAULT_SEO: SEOConfig = {
  title: "RefurbSwap - iPhones Reacondicionados Premium | Garantía 12 Meses",
  description: "Compra iPhones reacondicionados con garantía de 12 meses. Grado A y B disponibles. Entrega rápida y segura. Intercambia tu iPhone viejo por uno mejor.",
  keywords: "iPhone reacondicionado, iPhone usado, venta iPhone, intercambio iPhone, garantía iPhone, móviles baratos",
  type: "website",
  image: "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=1200&h=630&fit=crop",
  url: typeof window !== "undefined" ? window.location.href : "https://refurbswap.com"
};

export function useSEO(seoConfig?: Partial<SEOConfig>) {
  const config: SEOConfig = { ...DEFAULT_SEO, ...seoConfig };

  useEffect(() => {
    // Update document title
    document.title = config.title;

    // Update or create meta tags
    updateMetaTag("description", config.description);
    if (config.keywords) {
      updateMetaTag("keywords", config.keywords);
    }
    
    // Open Graph tags for social media
    updateMetaTag("og:title", config.title, "property");
    updateMetaTag("og:description", config.description, "property");
    updateMetaTag("og:type", config.type || "website", "property");
    updateMetaTag("og:image", config.image!, "property");
    updateMetaTag("og:url", config.url!, "property");
    updateMetaTag("og:site_name", "RefurbSwap", "property");
    updateMetaTag("og:locale", "es_ES", "property");

    // Twitter Card tags
    updateMetaTag("twitter:card", "summary_large_image", "name");
    updateMetaTag("twitter:title", config.title, "name");
    updateMetaTag("twitter:description", config.description, "name");
    updateMetaTag("twitter:image", config.image!, "name");

    // Additional SEO tags
    updateMetaTag("robots", "index, follow", "name");
    updateMetaTag("author", "RefurbSwap", "name");
    updateMetaTag("theme-color", "#2563eb", "name");

    // Mobile app capabilities
    updateMetaTag("apple-mobile-web-app-capable", "yes", "name");
    updateMetaTag("apple-mobile-web-app-status-bar-style", "default", "name");

    // Product-specific structured data for e-commerce
    if (config.type === "product" && config.price) {
      const structuredData = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": config.title,
        "description": config.description,
        "image": config.image,
        "brand": {
          "@type": "Brand",
          "name": config.brand || "Apple"
        },
        "offers": {
          "@type": "Offer",
          "price": String(config.price),
          "priceCurrency": config.currency || "EUR",
          "availability": `https://schema.org/${config.availability || "InStock"}`,
          "seller": {
            "@type": "Organization",
            "name": "RefurbSwap"
          }
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.8",
          "reviewCount": "245"
        }
      };
      updateStructuredData(structuredData);
    }

    // Organization structured data for general pages
    if (config.type === "website") {
      const organizationData = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "RefurbSwap",
        "url": "https://refurbswap.com",
        "logo": "https://images.unsplash.com/photo-1556656793-08538906a9f8?w=400&h=400&fit=crop",
        "description": "Especialistas en iPhones reacondicionados con garantía premium",
        "sameAs": [
          "https://facebook.com/refurbswap",
          "https://instagram.com/refurbswap"
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+34-608-671-219",
          "contactType": "customer service"
        }
      };
      updateStructuredData(organizationData);
    }

  }, [config.title, config.description, config.image, config.url, config.type, config.price]);

  return config;
}

function updateMetaTag(
  nameOrProperty: string, 
  content: string, 
  attributeType: "name" | "property" = "name"
) {
  if (!content) return;

  const attribute = attributeType;
  let element = document.querySelector(`meta[${attribute}="${nameOrProperty}"]`) as HTMLMetaElement;
  
  if (element) {
    element.content = content;
  } else {
    element = document.createElement("meta");
    element.setAttribute(attribute, nameOrProperty);
    element.content = content;
    document.head.appendChild(element);
  }
}

function updateStructuredData(data: any) {
  // Remove existing structured data
  const existing = document.querySelector('script[type="application/ld+json"][data-seo="true"]');
  if (existing) {
    existing.remove();
  }

  // Add new structured data
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.setAttribute("data-seo", "true");
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

// SEO utility functions for different page types
export const SEOTemplates = {
  home: (): SEOConfig => ({
    title: "RefurbSwap - iPhones Reacondicionados Premium | Garantía 12 Meses",
    description: "Descubre la mejor selección de iPhones reacondicionados con garantía de 12 meses. Grados A y B disponibles. Entrega en 24h y intercambio de tu móvil viejo.",
    keywords: "iPhone reacondicionado, iPhone barato, venta iPhone, garantía iPhone, móviles segunda mano",
    type: "website"
  }),

  catalog: (filters?: { search?: string; model?: string }): SEOConfig => ({
    title: `Catálogo iPhones Reacondicionados${filters?.model ? ` ${filters.model}` : ""} | RefurbSwap`,
    description: `Explora nuestro catálogo de iPhones reacondicionados${filters?.model ? ` ${filters.model}` : ""}. Todos los modelos disponibles con garantía premium y precios inmejorables.`,
    keywords: `iPhone ${filters?.model || ""} reacondicionado, catálogo iPhone, comprar iPhone usado`,
    type: "website"
  }),

  product: (product: { name: string; price: number; condition: string; storage: string; description?: string }): SEOConfig => ({
    title: `${product.name} ${product.storage} ${product.condition} - €${product.price} | RefurbSwap`,
    description: `Compra ${product.name} ${product.storage} en estado ${product.condition} por solo €${product.price}. Garantía 12 meses incluida. ${product.description || "iPhone reacondicionado premium"}`,
    keywords: `${product.name} reacondicionado, ${product.name} ${product.storage}, iPhone ${product.condition}`,
    type: "product",
    price: product.price.toString(),
    currency: "EUR",
    brand: "Apple",
    availability: "InStock"
  }),

  tradeIn: (): SEOConfig => ({
    title: "Intercambia tu iPhone | Valoración Gratuita | RefurbSwap",
    description: "Obtén la mejor valoración por tu iPhone usado. Proceso rápido y transparente. Intercámbialo por un iPhone reacondicionado premium con garantía.",
    keywords: "intercambio iPhone, vender iPhone, valoración iPhone, trade-in iPhone",
    type: "website"
  }),

  cart: (): SEOConfig => ({
    title: "Carrito de Compra | RefurbSwap",
    description: "Revisa tu carrito y finaliza tu compra de iPhones reacondicionados. Envío gratis y garantía de 12 meses incluida.",
    keywords: "comprar iPhone, carrito compra, checkout iPhone",
    type: "website"
  }),

  contact: (): SEOConfig => ({
    title: "Contacto | RefurbSwap - Atención al Cliente",
    description: "¿Necesitas ayuda? Contacta con nuestro equipo por WhatsApp, teléfono o email. Respuesta en menos de 24 horas. Estamos aquí para ayudarte.",
    keywords: "contacto RefurbSwap, atención cliente iPhone, WhatsApp soporte, teléfono atención",
    type: "website"
  })
};