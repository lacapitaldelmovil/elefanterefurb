// Script para actualizar URLs de imágenes de productos
// Mapeo de URLs de Unsplash a URLs de alta calidad
const imageMapping = {
  // iPhone 15 Pro Max
  "https://images.unsplash.com/photo-1695048133142-1a20484d2569": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-2.jpg"
  ],
  
  // iPhone 15 Pro  
  "https://images.unsplash.com/photo-1678685888221-cda773a3dcdb": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-1.jpg", 
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-2.jpg"
  ],

  // iPhone 15
  "https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg"
  ],

  // iPhone 14 Pro Max
  "https://images.unsplash.com/photo-1678685888221-cda773a3dcdb": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-2.jpg"
  ],

  // iPhone 13
  "https://images.unsplash.com/photo-1556656793-08538906a9f8": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-2.jpg"
  ]
};

// URLs específicas por modelo de iPhone
const phoneImages = {
  "iphone-15-pro-max": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-max-2.jpg"
  ],
  "iphone-15-pro": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-1.jpg", 
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-pro-2.jpg"
  ],
  "iphone-15-plus": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-plus-2.jpg"
  ],
  "iphone-15": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg"
  ],
  "iphone-14-pro-max": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-2.jpg"
  ],
  "iphone-14-pro": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-2.jpg"
  ],
  "iphone-14-plus": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-plus-2.jpg"
  ],
  "iphone-14": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-2.jpg"
  ],
  "iphone-13-pro-max": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-max-2.jpg"
  ],
  "iphone-13-pro": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-2.jpg"  
  ],
  "iphone-13-mini": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-mini-2.jpg"
  ],
  "iphone-13": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-2.jpg"
  ],
  "iphone-12-pro-max": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-2.jpg"
  ],
  "iphone-12-pro": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-2.jpg"
  ],
  "iphone-12-mini": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-mini-2.jpg"
  ],
  "iphone-12": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-r1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-r2.jpg"
  ],
  "iphone-11-pro-max": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-max-2.jpg"
  ],
  "iphone-11-pro": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-pro-2.jpg"
  ],
  "iphone-11": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-11-2.jpg"
  ],
  "iphone-se": [
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-1.jpg",
    "https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-se-2022-2.jpg"
  ]
};