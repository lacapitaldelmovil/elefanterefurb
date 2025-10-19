#!/bin/bash

# Script para actualizar todas las URLs de imágenes de Unsplash con URLs de GSMArena
cd /home/runner/workspace

# Backup del archivo original
cp server/storage.ts server/storage.ts.backup

# Reemplazos específicos para cada modelo de iPhone

# iPhone 15 - Azul
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.5&hue=220|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.5&hue=220|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-15-2.jpg|g' server/storage.ts

# iPhone 14 Pro Max - Space Black  
sed -i 's|https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=400&h=400&fit=crop&auto=format|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=400&h=400&fit=crop&auto=format&flip=h|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-max-2.jpg|g' server/storage.ts

# iPhone 14 Pro - Gold
sed -i 's|https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=400&h=400&fit=crop&auto=format&sat=1.2&hue=50|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.2&hue=50|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-pro-2.jpg|g' server/storage.ts

# iPhone 14 - Midnight (oscuro)
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.3&brightness=0.8|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.3&brightness=0.8|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-14-2.jpg|g' server/storage.ts

# iPhone 13 Pro - Graphite
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=0.2&brightness=0.7|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=0.2&brightness=0.7|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-13-pro-2.jpg|g' server/storage.ts

# iPhone 12 Pro Max - Pacific Blue
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.3&hue=210|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.3&hue=210|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-max-2.jpg|g' server/storage.ts

# iPhone 12 Pro - Gold
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&sat=1.2&hue=50|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-1.jpg|g' server/storage.ts
sed -i 's|https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&h=400&fit=crop&auto=format&flip=h&sat=1.2&hue=50|https://fdn2.gsmarena.com/vv/pics/apple/apple-iphone-12-pro-2.jpg|g' server/storage.ts

echo "URLs de imágenes actualizadas exitosamente"