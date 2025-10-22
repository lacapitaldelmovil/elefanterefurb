// Test API connectivity
fetch('http://localhost:5000/api/products')
  .then(res => res.json())
  .then(data => {
    console.log('✅ API responde correctamente');
    console.log(`📦 Productos encontrados: ${data.length}`);
    if (data.length > 0) {
      console.log(`🔥 Primer producto: ${data[0].model} - ${data[0].priceEur}€`);
    }
  })
  .catch(err => {
    console.error('❌ Error conectando al API:', err.message);
  });