// Test del endpoint de registro
const http = require('http');

const testData = {
  email: `test${Date.now()}@ejemplo.com`,
  password: "Test123456",
  firstName: "Test",
  lastName: "Usuario",
  phone: "123456789"
};

console.log("🧪 Probando endpoint /api/register");
console.log("📤 Datos:", { ...testData, password: "***" });

const data = JSON.stringify(testData);

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/register',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  console.log(`\n📡 Status: ${res.statusCode}`);
  console.log('📋 Headers:', res.headers);

  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });

  res.on('end', () => {
    console.log('\n📥 Respuesta:');
    try {
      const response = JSON.parse(body);
      if (response.passwordHash) {
        delete response.passwordHash;
      }
      console.log(JSON.stringify(response, null, 2));
      
      if (res.statusCode === 201) {
        console.log("\n✅ REGISTRO EXITOSO");
        
        // Ahora probar login
        testLogin(testData.email, testData.password);
      } else {
        console.log("\n❌ REGISTRO FALLÓ");
        process.exit(1);
      }
    } catch (e) {
      console.log(body);
      console.log("\n❌ Error parseando respuesta:", e.message);
      process.exit(1);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Error en la petición:', error.message);
  console.error('💡 Asegúrate de que el servidor esté ejecutándose: npm run dev');
  process.exit(1);
});

req.write(data);
req.end();

function testLogin(email, password) {
  console.log("\n\n🔑 Probando endpoint /api/login");
  console.log("📤 Email:", email);
  
  const loginData = JSON.stringify({ email, password });
  
  const loginOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': loginData.length
    }
  };
  
  const loginReq = http.request(loginOptions, (res) => {
    console.log(`\n📡 Status: ${res.statusCode}`);
    
    let body = '';
    res.on('data', (chunk) => {
      body += chunk;
    });
    
    res.on('end', () => {
      console.log('\n📥 Respuesta:');
      try {
        const response = JSON.parse(body);
        if (response.passwordHash) {
          delete response.passwordHash;
        }
        console.log(JSON.stringify(response, null, 2));
        
        if (res.statusCode === 200) {
          console.log("\n✅ LOGIN EXITOSO");
          console.log("\n🎉 TODO EL FLUJO FUNCIONA CORRECTAMENTE");
        } else {
          console.log("\n❌ LOGIN FALLÓ");
        }
      } catch (e) {
        console.log(body);
        console.log("\n❌ Error parseando respuesta:", e.message);
      }
    });
  });
  
  loginReq.on('error', (error) => {
    console.error('❌ Error en login:', error.message);
  });
  
  loginReq.write(loginData);
  loginReq.end();
}
